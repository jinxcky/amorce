/* Ajouté à chaque programme C : compte les malloc sans free, repère les débordements et les doubles free. */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
void *__real_malloc(size_t); void __real_free(void *);
typedef struct Bloc { struct Bloc *suivant; size_t taille; unsigned garde; unsigned pad; } Bloc;
static Bloc *tete; static const unsigned G = 0xA305CEu;
static void arret(const char *m) { fflush(stdout); fprintf(stderr, "@@%s@\n", m); _Exit(97); }
void *__wrap_malloc(size_t n) {
  if (n > 200000000u) return 0;
  Bloc *b = __real_malloc(sizeof(Bloc) + n + 4); if (!b) return 0;
  b->suivant = tete; b->taille = n; b->garde = G; tete = b;
  memset(b + 1, 0xCD, n); memcpy((char *)(b + 1) + n, &G, 4); return b + 1;
}
static void verifier(Bloc *b) { if (b->garde != G || memcmp((char *)(b + 1) + b->taille, &G, 4)) arret("Débordement"); }
void __wrap_free(void *p) {
  if (!p) return;
  for (Bloc **q = &tete; *q; q = &(*q)->suivant) if (*q + 1 == (Bloc *)p) { Bloc *b = *q; verifier(b); *q = b->suivant; b->garde = 0; __real_free(b); return; }
  arret("DoubleFree");
}
void *__wrap_calloc(size_t a, size_t b) { if (b && a > 200000000u / b) return 0; void *p = __wrap_malloc(a * b); if (p) memset(p, 0, a * b); return p; }
void *__wrap_realloc(void *p, size_t n) {
  if (!p) return __wrap_malloc(n);
  if (!n) { __wrap_free(p); return 0; }
  void *r = __wrap_malloc(n); if (!r) return 0;
  Bloc *b = (Bloc *)p - 1; memcpy(r, p, b->taille < n ? b->taille : n); __wrap_free(p); return r;
}
__attribute__((destructor)) static void bilan(void) {
  size_t n = 0, o = 0; for (Bloc *b = tete; b; b = b->suivant) { verifier(b); n++; o += b->taille; }
  fflush(stdout); if (n) fprintf(stderr, "@fuites %zu %zu\n", n, o);
}
