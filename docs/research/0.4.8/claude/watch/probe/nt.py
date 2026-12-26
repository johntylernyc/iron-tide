p="trace.ts"; t=open(p).read(); t=t.replace('if (bad) {','if (bad || process.argv[5]) {'); open("nt.ts","w").write(t)
