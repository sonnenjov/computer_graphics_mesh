function mapobj(obj) {
    const vs  = []
    const fs  = []
    const vts = []
    const fts = [];
    const lines = obj.split("\n");
    

    
    const parts = [];
    
    for (const line of lines) {
        parts.push(line.trim().split(/\s+/)); 
    };
    

    

    for (const part of parts) {
        if (part[0]== 'v') {
            vs.push({ x: Number(part[1]), y: Number(part[2]), z: Number(part[3]) });
        } else if (part[0] == 'f') {
            const idx   = part.slice(1).map(n => Number(n.split("/")[0]) - 1);
            const uvIdx = part.slice(1).map(n => Number(n.split("/")[1]) - 1);
           for (let i = 1; i < idx.length - 1; i++) {
                fs.push([idx[0], idx[i], idx[i + 1]]);
               fts.push([uvIdx[0], uvIdx[i], uvIdx[i + 1]]);

            }        
        } else if (part[0] == "vt") {
                vts.push({ u: Number(part[1]), v: Number(part[2])})
        }
        else {
            continue;
        }
    }
    return {vs,fs,vts,fts};
}
