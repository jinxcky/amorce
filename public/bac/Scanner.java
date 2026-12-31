// Remplace java.util.Scanner, absent du moteur Java pour navigateur. Mêmes méthodes, mêmes exceptions.
import java.util.NoSuchElementException;
public final class Scanner implements AutoCloseable {
    static String entree = "";
    static boolean manque = false;
    private static int place = 0;
    private final boolean clavier;
    private final String texte;
    private int ici = 0;
    public Scanner(java.io.InputStream f) { clavier = true; texte = ""; }
    public Scanner(String t) { clavier = false; texte = t; }
    private int voir() { String t = clavier ? entree : texte; int k = clavier ? place : ici; return k < t.length() ? t.charAt(k) : -1; }
    private void avancer() { if (clavier) place++; else ici++; }
    private void blancs() { while (voir() == ' ' || voir() == '\n' || voir() == '\r' || voir() == '\t') avancer(); }
    private void vide(String m) { if (clavier) manque = true; throw new NoSuchElementException(m); }
    public boolean hasNext() { blancs(); return voir() != -1; }
    public boolean hasNextInt() { blancs(); int k = voir(); return k == '-' || (k >= '0' && k <= '9'); }
    public boolean hasNextLine() { return voir() != -1; }
    public String next() { blancs(); if (voir() == -1) vide("plus rien à lire"); StringBuilder o = new StringBuilder(); while (voir() > ' ') { o.append((char) voir()); avancer(); } return o.toString(); }
    public String nextLine() { if (voir() == -1) vide("plus de ligne à lire"); StringBuilder o = new StringBuilder(); while (voir() != -1 && voir() != '\n') { if (voir() != '\r') o.append((char) voir()); avancer(); } avancer(); return o.toString(); }
    public int nextInt() { return Integer.parseInt(next()); }
    public long nextLong() { return Long.parseLong(next()); }
    public double nextDouble() { return Double.parseDouble(next()); }
    public boolean nextBoolean() { return Boolean.parseBoolean(next()); }
    public void close() { }
}
