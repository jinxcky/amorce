import json, sys
sys.dont_write_bytecode = True
sys.path.insert(0, "public/bac")
import harnais
demandes = json.load(sys.stdin)
print(json.dumps([json.loads(harnais.servir(json.dumps(d))) for d in demandes]))
