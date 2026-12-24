// =====================================================================================
// korak25.js - zavrsna verzija softverskog rasterizera (koraci 1-25)
// Nenad Jovanovic, 036054/24
// Novo u odnosu na korak22.js: dva odsjaja dlake (21b), peraja na obrisu (22b),
// Bezjeovi pramenovi (23), kamera po splajnu (24), teren kao Bezjeova povrs (25),
// optimizacije (brzi rasterizer, LOD ljuski, kes senki) i novi meni (Tab).
// =====================================================================================
const FOREGROUND = "#50FF50"
const BACKGROUND = "#101010"
const NEAR = 0.1;
const N = 256
let rezCrvena = 0;
let rezZelena = 0;
let rezPlava = 0;
const M = 2048;
let mapaVisina = new Float32Array(M*M);
let D = 512;
let mapaDlaka = new Float32Array(D*D);
let gustinaDlaka = 2;
let neravnine = false;
let kNeravnina = 16;
let kaiaKej = 0;          // taster Y: 0 Blin-Fong, 1 Kajia-Kej, 2 Kajia-Kej sa dva odsjaja
let alfaKrzno = 0.6;
let krzno = false;
let brLjuski = 16;
let prikazMeni = false;
let senkePoda = new Float32Array(N*N);
console.log(senkePoda)
let msKrzna = 0;



let kesX = NaN;
let kesY = 0;
let kesZ = 0;
let kesStanje = false;

const objA = {
    x:0,
    y:0,
    z:0,
    u:0,
    v:0,
    wx:0,
    wy:0,
    wz:0,
    nx:0,
    ny:0, 
    nz:0, 
    vid:0,
    lr:0,
    lg:0, 
    lb:0,
    tx:0,
    ty:0,
    tz:0,
    tw:0,
}



const objB = {
    x:0,
    y:0,
    z:0,
    u:0,
    v:0,
    wx:0,
    wy:0,
    wz:0,
    nx:0,
    ny:0, 
    nz:0, 
    vid:0,
    lr:0,
    lg:0, 
    lb:0,
    tx:0,
    ty:0,
    tz:0,
    tw:0,

}

const objC = {
    x:0,
    y:0,
    z:0,
    u:0,
    v:0,
    wx:0,
    wy:0,
    wz:0,
    nx:0,
    ny:0, 
    nz:0, 
    vid:0,
    lr:0,
    lg:0, 
    lb:0,
    tx:0,
    ty:0,
    tz:0,
    tw:0,


}


const trougao = {
    a:objA,
    b:objB,
    c:objC,
    mat: 0,
    id: 0
}


let small =  document.createElement('canvas');
let skala = 0.89;
small.width = window.innerWidth;
small.height = window.innerHeight;



small.width= Math.floor(small.width * skala);
small.height = Math.floor(small.height * skala);
grafika.width = window.innerWidth; 
grafika.height = window.innerHeight;
const ctxSmall =  small.getContext("2d");
const img = ctxSmall.createImageData(small.width, small.height);

let piks32 = new Uint32Array(img.data.buffer);
const ctx = grafika.getContext("2d");


let bojaRBuff = new Float32Array(img.width*img.height);

let bojaGBuff = new Float32Array(img.width*img.height);
let bojaBBuff = new Float32Array(img.width*img.height);


const zBuff = new Float32Array(img.width*img.height);
const matBuff = new Uint8Array(img.width*img.height);
const maskaSenke = new Uint8Array(img.width*img.height);







function setPixel(x,y,r,g,b){
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || x>= img.width || y < 0 || y >= img.height) {
        return;
    }
    const i = y *img.width + x;
    piks32[i]   =  (255 << 24) | (b << 16) | (g << 8) |  r
}





function drawLineH(p0,p1) {
     // BRESENHAM ALGORITAM
    p0 = { x: Math.round(p0.x), y: Math.round(p0.y) };
    p1 = { x: Math.round(p1.x), y: Math.round(p1.y) };
    if (p0.x > p1.x) {
        [p0.x,p1.x] = [p1.x, p0.x];
        [p0.y,p1.y] = [p1.y,p0.y];
    }

    let dx = p1.x - p0.x;
    let dy = p1.y - p0.y;
    let dir  = (dy<0) ? -1 : 1
    dy *= dir;
    if (dx != 0) {
        //const m = dy/dx;
        let y = p0.y;
            //const initiaVlP  = 2*dy - dx;
        let p = 2*dy -dx;
        for (let i =0;i<=dx;++i) {
            setPixel(p0.x+i,y,80,255,80);
            if (p >= 0) {
                y+=dir;
                p = p- 2*dx;
            }
            p = p+ 2*dy;
            
        }
    }

}







function drawLineV(p0,p1) {
 // BRESENHAM ALGORITAM
   
    p0 = { x: Math.round(p0.x), y: Math.round(p0.y) };
    p1 = { x: Math.round(p1.x), y: Math.round(p1.y) };

    if (p0.y > p1.y) {
        [p0.x,p1.x] = [p1.x, p0.x];
        [p0.y,p1.y] = [p1.y,p0.y];
    }

    let dx = p1.x - p0.x;
    let dy = p1.y - p0.y;
    let dir  = (dx<0) ? -1 : 1
    dx *= dir;
    if (dy != 0) {
        //const m = dy/dx;
        let x = p0.x;
            //const initiaVlP  = 2*dy - dx;
        let p = 2*dx -dy;
        for (let i =0;i<=dy;++i) {
            setPixel(x,p0.y+i,80,255,80);
            if (p >= 0) {
                x+=dir;
                p = p- 2*dy;
            }
            p = p+ 2*dx;
            
        }
    }

}










function drawLine(p0,p1) {




    //// DDA ALGORITAM
    ////const dx = p1.x-p0.x;
    ////const dy = p1.y-p0.y;
    ////const step = Math.max(Math.abs(dx), Math.abs(dy))    
    ////if (step != 0) {
        ////const stepX = dx/step;
        ////const stepY = dy/step;
        ////for (let i=0;i<=step;++i) {
            ////setPixel(Math.round(p0.x+i*stepX), Math.round(p0.y+i * stepY),80,255,80);
        ////}
    ////}
    //        //



    if (Math.abs(p1.x - p0.x) > Math.abs(p1.y - p0.y)) {
        drawLineH(p0,p1);
    } else {
        drawLineV(p0,p1);
    }
}

function point({ x , y }) {
    const s = 10;
    ctx.fillStyle = FOREGROUND;
    ctx.fillRect(x - s/2,y - s/2,s,s);
}



function screen(p) {
   return {
       x: (p.x+1)/2*img.width ,
       y: (1- (p.y+1)/2)*img.height,
   }

}
const FOV = Math.PI / 3;
const f = 1/Math.tan(FOV/2);

function project({x,y,z}) {
    return {
        x: x * f /z,
        y: y * f/z

    }
}





function rotate_xz({x,y,z}, angle) {
    let c  = Math.cos(angle);
    let s  = Math.sin(angle);
    return {
                x: x*c- z*s,
                y,
                z: x*s + z*c,
    }
}


function rotate_yz({x,y,z}, angle) {
    let c  = Math.cos(angle);
    let s  = Math.sin(angle);
    return {
                x: x,
                y: y*c - z*s,
                z: y*s + z*c,
    }
}


function rotate_xy({x,y,z}, angle) {
    let c  = Math.cos(angle);
    let s  = Math.sin(angle);
    return {
                x: x*c - y*s,
                y: x*s + y*c,
                z: z,
    }
}



const cam = {x:0,y:6,z:-19.5,yaw:0,pitch:0.3};   // KORAK 14: kamera malo iznad poda, gleda nadole



function wTc(p) {
    let x = p.x -cam.x;
    let y = p.y -cam.y;
    let z = p.z -cam.z;
    let c = Math.cos(-cam.yaw);
    let s = Math.sin(-cam.yaw);
    [x,z] = [x*c+z*s, -x*s+z*c];
    
    c = Math.cos(-cam.pitch); s = Math.sin(-cam.pitch);
    [y, z] = [y * c - z * s, y * s + z * c];
       return { x, y, z };

}


const {vs,fs,vts,fts} = mapobj(MODEL)

const brTrouglovaKengura = fs.length;
const brTemenaKengura = vs.length;
const colors = [];
const rand = () => Math.floor(Math.random()*256);
for (let f of fs) {
    colors.push([rand(),rand(),rand()])
}

let polazno = new Int32Array(3*brTrouglovaKengura);
let suprotna = new Int32Array(3*brTrouglovaKengura);
suprotna.fill(-1);
let izlazna = new Int32Array(brTemenaKengura);
izlazna.fill(-1);

let losiTr = new Uint8Array(brTrouglovaKengura);
const statMreze = {
    V: 0,
    E: 0,
    F: 0,
    gr_ivice: 0,
    ojler: 0,
    nesaglasne: 0,
    greske: 0,
    prosecna_valenca: 0,
    br_nemn_tem: 0,
    najveci_odnos:0,
    brojac_losih_trouglova:0,
}
let histogramValenci = new Int32Array(21);
let histogramOdnosaStranica = new Int32Array(5);
let valencTemena = new Int32Array(brTemenaKengura);



function linijaZH(Ax,Ay,Adub,Bx,By,Bdub,bojaR,bojaG,bojaB) {
    let ax = Math.round(Ax);
    let ay = Math.round(Ay);
    let bx = Math.round(Bx);
    let by = Math.round(By);
    let za = Adub;
    let zb = Bdub;




    if (ax > bx) {
        [ax,bx] = [bx, ax];
        [ay,by] = [by, ay];
        [za,zb] = [zb, za];
    }

    let dx = bx - ax;
    let dy = by - ay;
    let dir  = (dy<0) ? -1 : 1
    dy *= dir;
    if (dx != 0) {
        //const m = dy/dx;
        let y = ay;
            //const initiaVlP  = 2*dy - dx;
        let p = 2*dy -dx;
        for (let i =0;i<=dx;++i) {
            let xP = ax + i;
            let deoP = i/dx;
            let dub = za+deoP * (zb - za);
            if ((xP >= 0 && xP <= (img.width - 1)) &&  (y >= 0 && y <= (img.height - 1))) {
                let indeks = y * img.width + xP;
                if (dub <= zBuff[indeks] * 1.01) {
                    setPixel(xP,y,bojaR,bojaG,bojaB);
                }
            }
                
            if (p >= 0) {
                y+=dir;
                p = p- 2*dx;
            }
            p = p+ 2*dy;
            
        }
    }

}


let ljKamx = new Float32Array(brTemenaKengura);
let ljKamy = new Float32Array(brTemenaKengura);
let ljKamz = new Float32Array(brTemenaKengura);
let ljEkrx = new Float32Array(brTemenaKengura);
let ljEkry = new Float32Array(brTemenaKengura);

function temenaLjuske(h,vreme) {
        let cosY = Math.cos(-cam.yaw);
        let sinY = Math.sin(-cam.yaw);
        let cosP = Math.cos(-cam.pitch);
        let sinP = Math.sin(-cam.pitch);
        let pomeraj = duzinaDlaka * h;
        let spustanje = gravOn ? (0.5*duzinaDlaka*h*h) : 0;
        let jacinaVetra = vetarOn ? 0.3*duzinaDlaka*h*h :0 ;

    for(let i = 0; i < brTemenaKengura;i++) {
        let n = trouglovi.normaleTemena[i];
        let wx = vs[i].x +n.x *pomeraj + jacinaVetra*Math.sin(vreme*2+ i*0.37);
        let wy = vs[i].y +n.y *pomeraj -spustanje;;
        let wz = vs[i].z + n.z *pomeraj;
        wx-=cam.x;
        wy-=cam.y;
        wz-=cam.z;
        let x0 = wx * cosY + wz * sinY;
        let z1 = -wx * sinY + wz * cosY;
        let y2 = wy * cosP - z1 * sinP;
        let z2 = wy * sinP + z1 * cosP;
        ljKamx[i] = x0;
        ljKamy[i] = y2;
        ljKamz[i] = z2;;
        if (z2 >= NEAR) {
            ljEkrx[i] = (x0*f/z2 +1) / 2* img.width;
            ljEkry[i] = (1 - (y2*f/z2 +1) / 2) * img.height;
        } 

        }
  

}



function fillLjuska(i0,i1,i2,auv,buv,cuv,h) {
    if (ljKamz[i0] < NEAR || ljKamz[i1] < NEAR || ljKamz[i2] < NEAR) {
            return;
    }
    let e1x =  ljKamx[i1] - ljKamx[i0];
    let e1y =  ljKamy[i1] - ljKamy[i0];
    let e1z =  ljKamz[i1] - ljKamz[i0];
    let e2x =  ljKamx[i2] - ljKamx[i1];
    let e2y =  ljKamy[i2] - ljKamy[i1];
    let e2z =  ljKamz[i2] - ljKamz[i1];

    const fNX = e1y*e2z - e1z*e2y;
    const fNY = e1z*e2x - e1x*e2z;
    const fNZ = e1x*e2y - e1y*e2x;

    if (fNX*ljKamx[i0] + fNY*ljKamy[i0] + fNZ*ljKamz[i0] >0)  {
        return;
    }
    let ax = ljEkrx[i0];
    let ay = ljEkry[i0]
    let bx = ljEkrx[i1];
    let by = ljEkry[i1]
    let cx = ljEkrx[i2];
    let cy = ljEkry[i2]


  let maxX = Math.ceil(Math.max(ax,bx,cx))
    let minX = Math.floor(Math.min(ax,bx,cx))
    let maxY = Math.ceil(Math.max(ay,by,cy))
    let minY = Math.floor(Math.min(ay,by,cy))
    if (minX < 0) minX = 0;
    if (maxX > img.width -1) maxX = img.width -1;
    if (minY < 0) minY = 0;
    if (maxY > img.height -1) maxY = img.height -1;
    const surface = (bx -ax) * (cy-ay) - (by - ay ) * (cx -ax);
    if (surface == 0) {
        return;
    };

    let az=  ljKamz[i0];
    let bz = ljKamz[i1];
    let cz = ljKamz[i2];
    let iza = 1/az;
    let izb = 1/bz;
    let izc = 1/cz;
    let uza = auv.u*iza;
    let vza = auv.v*iza;
    let uzb = buv.u*izb;
    let vzb = buv.v*izb;
    let uzc = cuv.u*izc;
    let vzc = cuv.v*izc;
    


    let lra = svetloKrznaR[i0] *iza;
    let lrb = svetloKrznaR[i1] *izb;


    let lrc = svetloKrznaR[i2] *izc;


    let lga = svetloKrznaG[i0] *iza;
    let lgb =svetloKrznaG[i1] *izb;

    let lgc = svetloKrznaG[i2] *izc;


    let lba = svetloKrznaB[i0] * iza;
    let lbb = svetloKrznaB[i1] *izb;

    let lbc = svetloKrznaB[i2] *izc;

    let koren = 0.4+0.6*h;
    let alfa = alfaKrzno * (1-0.7*h)
    let pozadina = gama ? dekod[16] : 16/255;

    for (let y = minY; y<= maxY;y++) {
        for (let x = minX; x<=maxX;x++) {
            let piks_x = x+0.5;
            let piks_y = y+0.5;
            const w1 = (ax -cx) * (piks_y-cy) - (ay - cy ) * (piks_x -cx);
            const w0 = (cx -bx) * (piks_y-by) - (cy - by ) * (piks_x -bx);
            const w2 = (bx -ax) * (piks_y-ay) - (by - ay ) * (piks_x -ax);
             if (w0 >=0 && w1 >= 0 && w2 >= 0 || w0 <= 0 && w1 <= 0 && w2 <= 0 ) {
                let ta = w0/surface;
                let tb = w1/surface;
                let tc = w2/surface;
                let zi = y*img.width + x;
                 let dub = ta*az+tb*bz+tc*cz;
                 if (dub >= zBuff[zi]) {
                     continue;
                 }
                let iz = ta*iza+tb*izb+tc*izc;
                let u = (ta*uza+tb*uzb+tc*uzc)/iz;
                let v = (ta*vza+tb*vzb+tc*vzc)/iz;

                 let di = Math.floor(u*D*gustinaDlaka) & (D-1);
                 let dj = Math.floor(v*D*gustinaDlaka) & (D-1);

                 if (mapaDlaka[dj*D+di] < h) {
                    continue;
                 }

                tekstura(u,v);

                if (rezCrvena + rezZelena + rezPlava < 0.05) {
                    continue;
                } 
                if (matBuff[zi] === 255) {
                    bojaRBuff[zi] = pozadina
                    bojaGBuff[zi] = pozadina
                    bojaBBuff[zi] = pozadina
                    matBuff[zi] = 3;


                }



                 let sr = (ta*lra + tb*lrb + tc*lrc)/iz;
                 let sg = (ta*lga + tb*lgb + tc*lgc)/iz;
                 let sb = (ta*lba + tb*lbb + tc*lbc)/iz;
                 let cr = rezCrvena * sr * koren;
                 let cg = rezZelena * sg * koren;
                 let cb = rezPlava * sb * koren;

                    bojaRBuff[zi] = bojaRBuff[zi]*(1-alfa) + cr*alfa;
                    bojaGBuff[zi] = bojaGBuff[zi]*(1-alfa) + cg*alfa;
                    bojaBBuff[zi] = bojaBBuff[zi]*(1-alfa) + cb*alfa;


             }
        }
    }

}





function linijaZV(Ax,Ay,Adub,Bx,By,Bdub,bojaR,bojaG,bojaB) {
    let ax = Math.round(Ax);
    let ay = Math.round(Ay);
    let bx = Math.round(Bx);
    let by = Math.round(By);
    let za = Adub;
    let zb = Bdub;


   

    if (ay > by) {
        [ax,bx] = [bx, ax];
        [ay,by] = [by,ay];
        [za,zb] = [zb,za];
    }

    let dx = bx - ax;
    let dy = by - ay;
    let dir  = (dx<0) ? -1 : 1
    dx *= dir;
    if (dy != 0) {
        let x = ax;
            //const initiaVlP  = 2*dy - dx;
        let p = 2*dx -dy;
        for (let i =0;i<=dy;++i) {

            let yP = ay + i;
            let xP = x;
            let deoP = i/dy;
            let dub = za+deoP * (zb - za);
            if ((yP >= 0 && yP <= (img.height - 1)) &&  (xP >= 0 && xP <= (img.width - 1))) {
                let indeks = yP * img.width + xP;
                if (dub <= zBuff[indeks] * 1.01) {
                    setPixel(xP,yP,bojaR,bojaG,bojaB);
                }
            



            if (p >= 0) {
                x+=dir;
                p = p- 2*dy;
            }
            p = p+ 2*dx;
            
        }
    }

}
}










function linijaZ(Ax,Ay,Adub,Bx,By,Bdub,bojaR,bojaG,bojaB) {

  let ax = Math.round(Ax);
    let ay = Math.round(Ay);
    let bx = Math.round(Bx);
    let by = Math.round(By);
    let za = Adub;
    let zb = Bdub;




    if (Math.abs(bx - ax) > Math.abs(by - ay)) {
    
            linijaZH(ax,ay,za,bx,by,zb,bojaR,bojaG,bojaB);

    } else         
{
        linijaZV(ax,ay,za,bx,by,zb,bojaR,bojaG,bojaB);
    }
}

function point({ x , y }) {
    const s = 10;
    ctx.fillStyle = FOREGROUND;
    ctx.fillRect(x - s/2,y - s/2,s,s);
}



function screen(p) {
   return {
       x: (p.x+1)/2*img.width ,
       y: (1- (p.y+1)/2)*img.height,
   }

}

function project({x,y,z}) {
    return {
        x: x * f /z,
        y: y * f/z

    }
}































function analizirajMrezu() {
    
    let brTrouglovaTemena = new Int32Array(brTemenaKengura)
    const mapa = new Map();
    let nesaglasne = 0;
    const V =brTemenaKengura;
    for(let t = 0; t <brTrouglovaKengura;t++) {
        for (let k = 0;k<3;k++) {
            const h = 3*t+k;
            const a = fs[t][k];
            const b = fs[t][(k+1)%3]
            polazno[h] = a;
            if(izlazna[a] === -1) {
                izlazna[a] = h;
            }
            let kljuc = a*V+b;
            if (mapa.has(kljuc)) {
                nesaglasne+=1;
            } else {
                mapa.set(kljuc,h);
            }
        }


    }


      for(let t = 0; t <brTrouglovaKengura;t++) {
        for (let k = 0;k<3;k++) {
            const h = 3*t+k;
            const a = fs[t][k];
            const b = fs[t][(k+1)%3];
            const obrnut_kljuc = b*V+a;
            const vrednost = mapa.get(obrnut_kljuc);
            if (vrednost !== undefined) {
                suprotna[h] = vrednost
            }
        }


    }
    let greske = 0;
    let gr_ivice = 0;
    for(let z = 0;z<3*brTrouglovaKengura;z++) {
        const ostatak = z%3;
        const sledeca = z-ostatak + ((ostatak+1)%3 )
        const b = polazno[sledeca];
        let s = suprotna[z];
        if (s !== -1) {
            if (suprotna[s] !== z) {
                greske+=1;
            }
            if(polazno[s] !== b) {
                greske+=1;
            }
        } else {
            gr_ivice+=1;
        }
        
    }
    let brV = 0;
    statMreze.F = brTrouglovaKengura;
    statMreze.E = (3*statMreze.F + gr_ivice) /2 ;
    for (let i = 0;i<brTemenaKengura;i++) {
        if(izlazna[i] !== -1) {
            brV+=1;
        }
    }
    statMreze.V = brV;
    const ojler = statMreze.V - statMreze.E + statMreze.F;
    statMreze.ojler = ojler;
    statMreze.gr_ivice = gr_ivice;
    statMreze.greske = greske;
    statMreze.nesaglasne = nesaglasne;
    let brojTrouglova = new Int32Array(brTemenaKengura);


   for(let i =0;i< brTrouglovaKengura;i++) {
        if (izlazna[i] === -1) {
            continue;
        }

        brojTrouglova[fs[i][0]] += 1;
        brojTrouglova[fs[i][1]] += 1;
        brojTrouglova[fs[i][2]] += 1;
   }



let brValenci = 0;
let brNemnogostrukihTemena = 0;

    for (let v= 0;v<brTemenaKengura;v++) {
        if (izlazna[v] === -1) {
            continue;
        }
        const h0 = izlazna[v];
        let h = izlazna[v];
        let koraci = 0;

        while (true) {
            let ostatak = (h%3);
            let prethodna = h - ostatak + (ostatak+2) % 3;
            h = suprotna[prethodna];
            koraci+=1;
            if (h === -1) {
                break;
            } 
            if (h === h0) {
                break;
            } 
            if (koraci > 100) {
                console.error(v);
                break;
            }
        }
        if (koraci !== brojTrouglova[v]) {
            brNemnogostrukihTemena+=1;

        }
        histogramValenci[Math.min(koraci,20)] +=1;
        valencTemena[v] = koraci;
        brValenci+=koraci;

               }

    statMreze.prosecna_valenca = (brValenci) / statMreze.V;
    statMreze.br_nemn_tem = brNemnogostrukihTemena;
    

    for(let p=0;p<=20;p++) {
        if (histogramValenci[p] !== 0 ) {
            console.log("Valenca: ", p, "\nTemena: ", histogramValenci[p], "\nProcenat: " ,histogramValenci[p] / statMreze.V*100);
                   }
    }


    let najveciOdnos = 0;
    let brLosihTrouglova= 0;


        let najveci = 0;
    for (let t =0;t<brTrouglovaKengura;t++) {
        let A = vs[fs[t][0]];
        let B = vs[fs[t][1]];
        let C = vs[fs[t][2]];
        let dAB = Math.sqrt((Math.pow((B.x-A.x),2)) + (Math.pow((B.y-A.y),2)) + (Math.pow((B.z-A.z),2)));
        let dBC = Math.sqrt((Math.pow((C.x-B.x),2)) + (Math.pow((C.y-B.y),2)) + (Math.pow((C.z-B.z),2)))
        let dCA = Math.sqrt((Math.pow((A.x-C.x),2)) + (Math.pow((A.y-C.y),2)) + (Math.pow((A.z-C.z),2)))
        let najduza = Math.max(dAB,dCA,dBC);
        let najkraca = Math.min(dAB,dCA,dBC);
        let odnos = najduza / najkraca;
        let grupa = 0;


        if (odnos <= 1.5) {
            
                grupa = 0;

        } else if (odnos <=2) {

                grupa = 1;

        } else if (odnos <=3) {
            
                grupa = 2;

        } else if (odnos <=5) {

                grupa = 3;

        } else {
                
                grupa = 4;
 
        }
        
        histogramOdnosaStranica[grupa] +=1;
        if (odnos > najveci) {
            najveci = odnos;
        }
        if (odnos > 3) {
            losiTr[t] = 1;
            brLosihTrouglova+=1;
        }
    

    statMreze.brojac_losih_trouglova = brLosihTrouglova;
    statMreze.najveci_odnos = najveci;
    }

    let opis = ["do 1.5","1.5 do 2", "2 do 3", "3 do 5", "preko 5"];
    for (let k = 0; k<5;k++) {
        console.log(
            "Opis grupe: ", opis[k],
            "\nElement histograma odnosa: ", histogramOdnosaStranica[k],
            "\n% ", (histogramOdnosaStranica[k] / statMreze.F * 100).toFixed(1)
        );
    }


}
    analizirajMrezu()





















function nacrtajAnalizu() {
    for (let h = 0;h< brTrouglovaKengura*3;h++) {
        let s = suprotna[h];
        if (s !== -1 && s < h) {
            continue;
        }
        let a = polazno[h];
        let ostatak = h%3;
        let sledece = h-ostatak + (ostatak+1) %3;

        let b = polazno[sledece];


        if (kamZ[a] < NEAR || kamZ[b] < NEAR) {
            continue;
        }
        let cr = 255;
        let cg = 255;
        let cb = 255;
        if (s === -1) {
            cr = 255;
            cg = 50;
            cb = 50;
        } else if (losiTr[Math.floor(h/3)] === 1 || losiTr[Math.floor(s/3)] === 1) {
            cr = 255;
            cg = 220;
            cb = 60;
        } else {
            cr = 170;
            cg = 170;
            cb = 170;

        }
        linijaZ(ekrX[a], ekrY[a], kamZ[a],ekrX[b], ekrY[b], kamZ[b], cr,cg,cb);
    }
}

function nacrtajValencu() {
    for(let h = 0; h<brTemenaKengura;h++) {
        if (kamZ[h] < NEAR) { 
            continue;
    }
        let px = Math.round(ekrX[h]);
        let py = Math.round(ekrY[h]);
        if ((px <1 || px > img.width -2) || (py <1 || py > img.height-2) ) {
            continue;
        }
        let indeks = py * img.width + px;
        if (kamZ[h] > zBuff[indeks] * 1.01) {
            continue;
        }

        let cr = 0;
        let cg = 0;
        let cb = 0;
        if(valencTemena[h] === 6) { 
            cr = 60;
            cg = 220;
            cb = 60;


        } else if (valencTemena[h] === 5 || valencTemena[h] === 7) {
            cr = 70;
            cg = 140;
            cb = 255;
        } else {
            cr = 255;
            cg = 60;
            cb = 60;
        }
        for (let ox = -1; ox<=1;ox++) {
            for  (let oy =-1;oy<=1;oy++) {
                setPixel(px+ox,py+oy,cr,cg,cb);
            }
        }
    }
}
        



let minX = Infinity, minY = Infinity, minZ =  Infinity; 
let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity; 

for (let v of vs) {
    minX = Math.min(v.x,minX);
    minY = Math.min(v.y,minY);
    minZ = Math.min(v.z,minZ);
    maxX = Math.max(v.x,maxX);
    maxY = Math.max(v.y,maxY);
    maxZ = Math.max(v.z,maxZ);
}
let cX = (minX+maxX) / 2;
let cY = (minY+maxY) / 2;
let cZ = (minZ+maxZ) / 2;













const svetlost_model = {
    pozicija: {
        x:0,
        y:0,
        z:0
    },
    brzina: Math.PI / 4,
    pauza: false,
    rucno: false,       // KORAK 16: svetlo postavljeno klikom (ne kruzi)
    ugao_orbite: 0,
    polupr_R: 1.5*(Math.max((maxX - minX),(maxY - minY),(maxZ - minZ))),
    visina_H: (maxY - minY) * 1.3,   // KORAK 14: svetlo iznad modela, da senka padne na pod
    // slabljenje min(1, 1 / (c1 + c2*d + c3*d^2))   (knjiga, str. 131)
    c1: 1,
    c2: 0,
    c3: 0,
    // KORAK 13: boja svetla (HSV -> RGB) i jacina
    nijansa: 35,        // H u stepenima: 35 = toplo narandzasto
    zasicenost: 0.35,   // S: 0 = belo svetlo
    jacina: 1.0,
    boja: { r: 1, g: 1, b: 1 },
    reflektor: false,
    ugaoSpolja: 25,
    ugaoUnutra: 20,
    e: 4,
    pravac: {
        x: 0,
        y: 0,
        z: 0,
    },
    kosSpolja: 0,
    kosUnutra: 0,
    disk_R: 0.5,
    uzorci: 9,
    adapt_uzork: false
}
svetlost_model.kosSpolja = Math.cos((svetlost_model.ugaoSpolja* Math.PI) / 180);
svetlost_model.kosUnutra = Math.cos((svetlost_model.ugaoUnutra* Math.PI) / 180);


const drugo_svetlo = {
    pozicija: {
        x: cX + 0.6 * svetlost_model.polupr_R,
        y: cY + 2 * svetlost_model.visina_H,
        z: cZ + 0.8 * svetlost_model.polupr_R,
    },
    boja: { r: 0.35, g: 0.5, b: 1.0 },
    jacina: 0.7,
    c1: 1, c2: 0, c3: 0,
    ukljuceno: true,
}


function hsvURgb(h, s, v) {
    h = ((h % 360) + 360) % 360;
    if (s === 0) return { r: v, g: v, b: v };
    const sektor = Math.floor(h / 60);
    const f = h / 60 - sektor;
    const p = v * (1 - s);
    const q = v * (1 - s * f);
    const t = v * (1 - s * (1 - f));
    switch (sektor) {
        case 0: return { r: v, g: t, b: p };
        case 1: return { r: q, g: v, b: p };
        case 2: return { r: p, g: v, b: t };
        case 3: return { r: p, g: q, b: v };
        case 4: return { r: t, g: p, b: v };
        default: return { r: v, g: p, b: q };
    }
}


const GAMA = 2.2;
let gama = true;      // taster K
let tonsko = true;    // taster T: c / (1 + c) umesto odsecanja
// dekodiranje: 8-bitna sRGB vrednost -> linearna [0, 1]
let prikazMere = 0;
const dekod = new Float32Array(256);
for (let i = 0; i < 256; i++) dekod[i] = Math.pow(i / 255, GAMA);
// kodiranje: linearna [0, 1] -> 8-bitna; tabela od 4096 vrednosti umesto Math.pow po pikselu
const KOD_N = 4096;
const kod = new Uint8ClampedArray(KOD_N + 1);
for (let i = 0; i <= KOD_N; i++) kod[i] = Math.round(255 * Math.pow(i / KOD_N, 1 / GAMA));
function izlaz(c) {
    if (tonsko) c = c / (1 + c);
    if (c <= 0) return 0;
    if (c >= 1) return 255;
    return gama ? kod[(c * KOD_N) | 0] : c * 255;
}


function zrakF(px,py,pz,ax,ay,az,bx,by,bz,ugao,poluprecnik) {
    let sinus = Math.sin(ugao);
    let kosinus = Math.cos(ugao);

    let qx =  svetlost_model.pozicija.x+ svetlost_model.disk_R*poluprecnik * (kosinus*ax + sinus*bx);
    let qy =  svetlost_model.pozicija.y+ svetlost_model.disk_R*poluprecnik * (kosinus*ay + sinus*by);
    let qz =  svetlost_model.pozicija.z+ svetlost_model.disk_R*poluprecnik * (kosinus*az + sinus*bz);

    let pravacX = qx - px;
    let pravacY = qy - py;
    let pravacZ = qz - pz;


    if(presekBVH(px,py,pz,pravacX,pravacY,pravacZ,1e-6,1,true)) {
        return true;
    } else {
        return false;
    }
}

function senkeSvetlo(px,py,pz,indeks) {
    let vrednost = 0;
    let dx,dy,dz;
    let pomX = 0;
    let pomY = 1;
    let pomZ = 0;

    if( svetlost_model.disk_R === 0) {
        dx = svetlost_model.pozicija.x - px;
        dy = svetlost_model.pozicija.y - py;
        dz = svetlost_model.pozicija.z - pz;
       if(presekBVH(px,py,pz,dx,dy,dz,1e-6,1,true)) {
            return 0;
       } 
        return 1;
    } 
    let wx = svetlost_model.pozicija.x -px;
    let wy = svetlost_model.pozicija.y -py;
    let wz = svetlost_model.pozicija.z -pz;
    let dxyz = Math.sqrt((wx*wx)+(wy*wy)+(wz*wz))
    let dwx = wx/dxyz;
    let dwy = wy/dxyz;
    let dwz = wz/dxyz;
    if (Math.abs(dwy) > 0.99) {
        pomX = 1;
        pomY = 0;
        pomZ = 0;
    } 
    let ax = pomY * dwz - pomZ * dwy;
    let ay = pomZ * dwx - pomX * dwz;
    let az = pomX * dwy - pomY * dwx;
    let da = Math.sqrt((ax*ax)+(ay*ay)+(az*az));
    ax/=da;
    ay/=da;
    az/=da;

    let bx = dwy * az - dwz * ay;
    let by = dwz * ax - dwx * az;
    let bz = dwx * ay - dwy * ax;

    let rot = Math.sin(indeks * 12.2567)*47358.5467;
    rot = ((rot) - Math.floor(rot)) * Math.PI*2;
    if (svetlost_model.adapt_uzork === true) {
        let counter = 0;
        for (let k = 0; k <=3;k++) {
            let pomUgao = rot+k * (Math.PI / 2);
            if (zrakF(px,py,pz,ax,ay,az,bx,by,bz,pomUgao,1) === true ) {
                counter+=1;
            }
        }
        if (counter === 4) {
            return 0;
        }
        if (counter === 0) {
            return 1;
        }
        
           }


    let n = Math.round(Math.sqrt(svetlost_model.uzorci));
    let br = 0;
    for(let ix=0; ix <= n-1;ix++) {
        for (let iy=0;iy<=n-1;iy++) {
            const u = (ix+0.5) / n;
            const v = (iy+0.5) / n;
            const poluprecnik = Math.sqrt(u);
            const ugao = 2*Math.PI * v +  rot;
            if (zrakF(px,py,pz,ax,ay,az,bx,by,bz,ugao,poluprecnik) === false ) {
                br+=1;
            }
        
        }
    }
    return br/ (n*n);

}

const FPS = 60;
let dz = 1;
let angle = 0

function line(p1,p2) {
    ctx.lineWidth =2;
    ctx.strokeStyle = FOREGROUND;
    ctx.beginPath();
    ctx.moveTo(p1.x,p1.y);
    ctx.lineTo(p2.x,p2.y);
    ctx.stroke();

}

function translate_z({x,y,z},dz) {
    return {x,y,z: z+dz}

}

function translate_y({x,y,z},dz) {
    return {x,y:y+dz,z}

}

function translate_x({x,y,z},dz) {
    return {x:x+dz,y,z}

}

const keys = new Set();
window.addEventListener("keydown", e => keys.add(e.key.toLowerCase()))
window.addEventListener("keyup", e => keys.delete(e.key.toLowerCase()))
window.addEventListener("keydown", e=> {
    if (e.key.toLowerCase() === 'l'  && !e.repeat ) {

        if (svetlost_model.rucno) { svetlost_model.rucno = false; svetlost_model.pauza = false; oznacenTrougao = -1; return; }
        svetlost_model.pauza = !svetlost_model.pauza;
        console.log(svetlost_model.pauza);
    }
    





})




let fong = true;
window.addEventListener("keydown", e => {

 if (e.key === 'Tab' ) {
        e.preventDefault();
        prikazMeni =  !prikazMeni;
}


    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === ']') { 
        materijal.sjajnost = Math.min(512, materijal.sjajnost * 2); console.log("sjajnost", materijal.sjajnost); 
        materijal.kvadriranja = Math.round(Math.log2(materijal.sjajnost));
    }
    if (k === '[') { 
        materijal.sjajnost = Math.max(1, materijal.sjajnost / 2); console.log("sjajnost", materijal.sjajnost); 
        materijal.kvadriranja = Math.round(Math.log2(materijal.sjajnost));
    }
    
    // KORAK 13
    if (k === 'h') { svetlost_model.nijansa = (svetlost_model.nijansa + 30) % 360; console.log("nijansa", svetlost_model.nijansa); }
    if (k === 'j') { svetlost_model.zasicenost = svetlost_model.zasicenost > 0 ? 0 : 0.35; }
    if (k === '2') { drugo_svetlo.ukljuceno = !drugo_svetlo.ukljuceno; }
    if (k === 'k') { gama = !gama; console.log("gama", gama); }
    if (k === 't') { tonsko = !tonsko; console.log("tonsko preslikavanje", tonsko); }
    if (k === 'p') { senke_proj = !senke_proj; console.log("projektivne senke", senke_proj); }
    // KORAK 15
    if (k === 'r') { senke_zraci = !senke_zraci; console.log("senke zracima", senke_zraci); }
    if (k === 'b') { bvhDubina = (bvhDubina + 1) % 11; console.log("prikaz BVH, dubina", bvhDubina); }
    if (k === 'n') { uporediBrzinu(); }
    if (k ===' ') { 
    svetlost_model.reflektor = !svetlost_model.reflektor
    }
    if (k === '-') {
            svetlost_model.ugaoSpolja = Math.max(5,svetlost_model.ugaoSpolja -5)
           
            svetlost_model.ugaoUnutra = Math.max(0,(svetlost_model.ugaoSpolja - 5))
            svetlost_model.kosSpolja = Math.cos((svetlost_model.ugaoSpolja* Math.PI) / 180);
            svetlost_model.kosUnutra = Math.cos((svetlost_model.ugaoUnutra* Math.PI) / 180);

    }
    if (k === '=') {
        svetlost_model.ugaoSpolja = Math.min(80,svetlost_model.ugaoSpolja +5)
        
        svetlost_model.ugaoUnutra = Math.max(0,(svetlost_model.ugaoSpolja - 5))
        svetlost_model.kosSpolja = Math.cos((svetlost_model.ugaoSpolja* Math.PI) / 180);
        svetlost_model.kosUnutra = Math.cos((svetlost_model.ugaoUnutra* Math.PI) / 180);
        }
    if (k === "4") {
        if (prikazMere < 2) {
            prikazMere+=1;
        } else {
            prikazMere=0;
        }
        console.log(prikazMere)
    }
    if (k==='e') {
        neravnine=!neravnine;
        console.log(neravnine)
    }
    if (k==="z") {
        kNeravnina*=0.7;
        console.log(kNeravnina)
    }
    if (k==="x") {
        kNeravnina*=1.4;
    }
    if (k === "y") {
        kaiaKej = (kaiaKej + 1) % 3;
    }
    if (k === "f") {
        krzno = !krzno;
    } 
    if ( k === "5") {
        brLjuski = Math.max(4, (brLjuski) / 2);
        console.log(brLjuski)
    }
    if ( k === "6") {
        brLjuski = Math.min(32, (brLjuski* 2))   
 
    console.log(brLjuski)
    
    }
     if ( k === "7") {
        duzinaDlaka*=0.8;

    }
    if ( k === "8") {
        duzinaDlaka*= 1.25;

    }
     if ( k === "v") {
        gravOn = !gravOn;
     }
    if ( k === "i") {
       vetarOn = !vetarOn;    
    }

    
})
function getRandomColor() {
  var letters = '0123456789ABCDEF';
  var color = '#';
  for (var i = 0; i < 6; i++) {
    color += letters[Math.floor(Math.random() * 16)];
  }
  return color;
}

function fillTriangle({a,b,c,mat,id}) {
    const oznacen = (id === oznacenTrougao);   // KORAK 16
    trenutniMaterijal = (mat === 1) ? materijalPoda : materijal;
    let maxX = Math.ceil(Math.max(a.x,b.x,c.x))
    let minX = Math.floor(Math.min(a.x,b.x,c.x))
    let maxY = Math.ceil(Math.max(a.y,b.y,c.y))
    let minY = Math.floor(Math.min(a.y,b.y,c.y))
    if (minX < 0) minX = 0;
    if (maxX > img.width -1) maxX = img.width -1;
    if (minY < 0) minY = 0;
    if (maxY > img.height -1) maxY = img.height -1;
    const surface = (b.x -a.x) * (c.y-a.y) - (b.y - a.y ) * (c.x -a.x);
    if (surface == 0) {
        return;
    }

    const iza = 1/a.z
    const uza = a.u/a.z
    const vza = a.v/a.z

    const izb = 1/b.z
    const uzb = b.u/b.z
    const vzb = b.v/b.z

    const izc = 1/c.z
    const uzc = c.u/c.z
    const vzc = c.v/c.z

    // KORAK 12: svetska pozicija i normala podeljene sa z (perspektivno korektno, kao u i v)
    const wxa = a.wx/a.z, wya = a.wy/a.z, wza = a.wz/a.z;
    const nxa = a.nx/a.z, nya = a.ny/a.z, nza = a.nz/a.z;
    const wxb = b.wx/b.z, wyb = b.wy/b.z, wzb = b.wz/b.z;
    const nxb = b.nx/b.z, nyb = b.ny/b.z, nzb = b.nz/b.z;
    const wxc = c.wx/c.z, wyc = c.wy/c.z, wzc = c.wz/c.z;
    const nxc = c.nx/c.z, nyc = c.ny/c.z, nzc = c.nz/c.z;
    const txa = a.tx/a.z, tya = a.ty/a.z, tza = a.tz/a.z;
    const txb = b.tx/b.z, tyb = b.ty/b.z, tzb = b.tz/b.z;
    const txc = c.tx/c.z, tyc = c.ty/c.z, tzc = c.tz/c.z;
       



    // OPTIMIZACIJA: ivicne funkcije su linearne, pa se za svaki red racuna tacan opseg x unutar trougla
    let A0 = b.y - c.y, B0 = c.x - b.x, C0 = (c.y - b.y) * b.x - (c.x - b.x) * b.y;
    let A1 = c.y - a.y, B1 = a.x - c.x, C1 = (a.y - c.y) * c.x - (a.x - c.x) * c.y;
    let A2 = a.y - b.y, B2 = b.x - a.x, C2 = (b.y - a.y) * a.x - (b.x - a.x) * a.y;
    if (surface < 0) { A0 = -A0; B0 = -B0; C0 = -C0; A1 = -A1; B1 = -B1; C1 = -C1; A2 = -A2; B2 = -B2; C2 = -C2; }

    for(let y=minY;y<= maxY;y++) {
        let xOd = minX, xDo = maxX;
        if (optKrzno) {
            const py = y + 0.5;
            opseg.lo = minX; opseg.hi = maxX;
            suziOpseg(A0, B0, C0, py); suziOpseg(A1, B1, C1, py); suziOpseg(A2, B2, C2, py);
            xOd = opseg.lo; xDo = opseg.hi;
            if (xOd > xDo) continue;
        }
        for(let x=xOd;x<= xDo;x++) {
            const piks_x = x + 0.5, piks_y = y + 0.5;   // KORAK 14: brojevi umesto novog objekta za svaki piksel
      
            const w1 = (a.x -c.x) * (piks_y-c.y) - (a.y - c.y ) * (piks_x -c.x);
            const w0 = (c.x -b.x) * (piks_y-b.y) - (c.y - b.y ) * (piks_x -b.x);
            const w2 = (b.x -a.x) * (piks_y-a.y) - (b.y - a.y ) * (piks_x -a.x);
             if (w0 >=0 && w1 >= 0 && w2 >= 0 || w0 <= 0 && w1 <= 0 && w2 <= 0 ) {
             

            let tezina_a = w0/surface;
            let tezina_b = w1/surface;
            let tezina_c = w2/surface;
            

            let dubina_piksela = tezina_a * a.z + tezina_b * b.z + tezina_c * c.z;
            const zi = y * img.width + x;
            if(dubina_piksela < zBuff[zi]) {  
            zBuff[zi] = dubina_piksela;
            matBuff[zi] = mat;
            const iz = tezina_a * iza + tezina_b * izb + tezina_c * izc;
            const uz = tezina_a * uza + tezina_b * uzb + tezina_c * uzc;
            const vz = tezina_a * vza + tezina_b * vzb + tezina_c * vzc;

            const u = uz / iz;
            const v = vz / iz;
            if (mat !== 1) {
                tekstura(u,v);
                if (kaiaKej === 2) pomerajDlake = mapaVisina[(Math.floor(v*M) & (M-1))*M + (Math.floor(u*M) & (M-1))] / 1.75 - 0.5;
                // Fongovo sencenje (kengur): interpoliraj poziciju i normalu, pa racunaj svetlo u pikselu
                const px = (tezina_a*wxa + tezina_b*wxb + tezina_c*wxc) / iz;
                const py = (tezina_a*wya + tezina_b*wyb + tezina_c*wyc) / iz;
                const pz = (tezina_a*wza + tezina_b*wzb + tezina_c*wzc) / iz;
                const nx = (tezina_a*nxa + tezina_b*nxb + tezina_c*nxc) / iz;
                const ny = (tezina_a*nya + tezina_b*nyb + tezina_c*nyc) / iz;
                const nz = (tezina_a*nza + tezina_b*nzb + tezina_c*nzc) / iz;
                const tx = (tezina_a*txa + tezina_b*txb + tezina_c*txc) / iz;
                const ty = (tezina_a*tya + tezina_b*tyb + tezina_c*tyc) / iz;
                const tz = (tezina_a*tza + tezina_b*tzb + tezina_c*tzc) / iz;
                let qx = nx;
                let qy = ny;
                let qz = nz;

                trenutnaVidljivost = (tezina_a*a.vid/a.z + tezina_b*b.vid/b.z + tezina_c*c.vid/c.z) / iz;

                let dN= Math.sqrt(qx*qx + qy*qy + qz*qz);

                qx/=dN;
                qy/=dN;
                qz/=dN;
                let tx2 = tx;
                let ty2 = ty;
                let tz2 = tz;
                let sk = qx*tx2 + qy *ty2+qz*tz2;

                tx2-=qx*sk;
                ty2-=qy*sk;
                tz2-=qz*sk;

                let dT = Math.sqrt(tx2*tx2+ty2*ty2+tz2*tz2);

                if ((dT < 0.5 || (tx2*tanTrX[id] + ty2*tanTrY[id] + tz2*tanTrZ[id]) < 0.8*dT) && (tanTrX[id] !== 0 || tanTrY[id] !== 0 || tanTrZ[id] !== 0))
                {
                    tx2 = tanTrX[id];
                    ty2 = tanTrY[id];
                    tz2 = tanTrZ[id];
                    let sk = qx*tx2 + qy *ty2+qz*tz2;
                 tx2-=qx*sk;
                ty2-=qy*sk;
                tz2-=qz*sk;

                
                dT = Math.sqrt(tx2*tx2+ty2*ty2+tz2*tz2);
                    
                }

                if (dT > 0) {
                    tx2/=dT;
                    ty2/=dT;
                    tz2/=dT;
                }
            if(neravnine) {
                
               
                const bx2 = a.tw* (qy*tz2-qz*ty2);
                const by2 = a.tw* (qz*tx2-qx*tz2);
                const bz2 = a.tw* (qx*ty2-qy*tx2);

                let mi = Math.floor(u*M) & (M-1);
                let mi1 = mi+1 & M-1;
                let mj = Math.floor(v*M) & (M-1);
                let mj1 = mj+1 & M-1;
                let h0 = mapaVisina[mj*M+mi];
                let h1 = mapaVisina[mj*M+mi1]
                let h2 = mapaVisina[mj1*M+mi];
                let hu = h1 - h0;
                let hv = h2 - h0;
                let novaNormX =  qx - kNeravnina * (hu*tx2+hv*bx2)
                let novaNormY =  qy - kNeravnina * (hu*ty2+hv*by2)
                let novaNormZ =  qz - kNeravnina * (hu*tz2+hv*bz2)
               
                let novaNormD = Math.sqrt(novaNormX*novaNormX+novaNormY*novaNormY+novaNormZ*novaNormZ)

                qx = novaNormX;
                qy = novaNormY;
                qz = novaNormZ;
                

                qx/=novaNormD;
                qy/=novaNormD;
                qz/=novaNormD;
            }

                osvetliPiksel(px, py, pz, qx, qy, qz,tx2,ty2,tz2);
            } else {
                teksturaPoda(u,v);

               let su =  u*N - 0.5;
               let sv =  v*N - 0.5;
                let i0 = Math.min(N-1,Math.max(0,Math.floor(su)));
                let j0 = Math.min(N-1,Math.max(0,Math.floor(sv)));
                let j1 = Math.min(N-1,Math.max(0,j0+1));
                let i1 = Math.min(N-1,Math.max(0,i0+1));

                let fu = su - Math.floor(su);
                let fv = sv - Math.floor(sv);
                rezultat.r = (tezina_a*a.lr/a.z + tezina_b*b.lr/b.z + tezina_c*c.lr/c.z) / iz;
                rezultat.g = (tezina_a*a.lg/a.z + tezina_b*b.lg/b.z + tezina_c*c.lg/c.z) / iz;
                rezultat.b = (tezina_a*a.lb/a.z + tezina_b*b.lb/b.z + tezina_c*c.lb/c.z) / iz;
                rezultat.sr = rezultat.sg = rezultat.sb = 0;


                let t00 = senkePoda[j0*N + i0]; 
                let t01 = senkePoda[j0*N + i1]; 
                let t10 = senkePoda[j1*N + i0]; 
                let t11 = senkePoda[j1*N + i1]; 
                

                let gore = t00 + fu * (t01-t00);
                let dole = t10 + fu * (t11-t10);
                let s = gore + fv * (dole-gore);

                let faktor = 1 - (1-TAMA_SENKE) * (1-s);

                rezultat.r*= faktor;
                rezultat.g*= faktor;
                rezultat.b*= faktor;
            }
          
            const r = rezCrvena * rezultat.r + rezultat.sr;
            const g = rezZelena * rezultat.g + rezultat.sg;
            const bl = rezPlava * rezultat.b + rezultat.sb;
            if (oznacen) { 
                setPixel(x, y, 80, 255, 80); 
                matBuff[zi] = 2;

                continue;

            }      
                bojaRBuff[zi] = r;
                bojaGBuff[zi] = g;
                bojaBBuff[zi] = bl;
            }           
    
    }           
        
   }
        

  }
}


function clear() {
    if (optKrzno) { piks32.fill(POZADINA_PAK); zBuff.fill(Infinity); matBuff.fill(255); return; }
    for (let i = 0; i < img.data.length; i += 4) {
        img.data[i]     = 16;   // R
        img.data[i + 1] = 16;   // G
        img.data[i + 2] = 16;   // B
        img.data[i + 3] = 255;  // A
        
    }
    zBuff.fill(Infinity);
    matBuff.fill(255);

}
function oduzimanjevektora(v1,v2) {
    return {
        x: v2.x - v1.x,
        y: v2.y - v1.y,
        z:v2.z - v1.z
    }
}


function sabiranjevektora(v1,v2) {
    return {
        x: v2.x + v1.x,
        y: v2.y + v1.y,
        z:v2.z + v1.z
    }
}



function vektorski(v1,v2) {
    return {
        x: v1.y*v2.z - v1.z *v2.y,
        y: v1.z*v2.x - v1.x *v2.z,
        z: v1.x*v2.y - v1.y *v2.x,
    }
}


function skalarni(v1,v2) {
    return v1.x*v2.x + v1.y*v2.y + v1.z*v2.z;
}

function duzina(v1)
{
    let sqrrt = Math.sqrt(Math.pow(v1.x,2)+Math.pow(v1.y,2)+Math.pow(v1.z,2))
    return sqrrt;
}

function normalizacija(v,duzina) {
    if (duzina == 0) {
        return v;
    }
    return {
        x: v.x/duzina,
        y: v.y/duzina,
        z: v.z/duzina

    }
}


function presek(p,q) {
    const t = (NEAR - p.z) / (q.z -p.z)
    return {
        x: p.x + t * (q.x-p.x),
        y: p.y + t * (q.y-p.y),
        z: p.z + t * (q.z-p.z),
        u: p.u + t * (q.u-p.u),
        v: p.v + t * (q.v-p.v),
        wx: p.wx + t * (q.wx-p.wx),
        wy: p.wy + t * (q.wy-p.wy),
        wz: p.wz + t * (q.wz-p.wz),
        nx: p.nx + t * (q.nx-p.nx),
        ny: p.ny + t * (q.ny-p.ny),
        nz: p.nz + t * (q.nz-p.nz),
        vid: p.vid + t * (q.vid-p.vid),
        lr: p.lr + t * (q.lr-p.lr), lg: p.lg + t * (q.lg-p.lg), lb: p.lb + t * (q.lb-p.lb),
        tx: p.tx + t * (q.tx-p.tx),
        ty: p.ty + t * (q.ty-p.ty),
        tz: p.tz + t * (q.tz-p.tz),
        tw: p.tw + t * (q.tw-p.tw),
    }
}

function tekstura(u,v) {
    let x = Math.floor(u * tex.width);
    let y = Math.floor((1-v) * tex.height);
    x = Math.max(0,Math.min(tex.width -1,x));
    y = Math.max(0,Math.min(tex.height -1,y));
    const i = (y * tex.width +x)* 4;
    if (gama) {
        rezCrvena = dekod[tex.data[i]];
        rezZelena = dekod[tex.data[i+1]];
        rezPlava = dekod[tex.data[i+2]];

} else {


    rezCrvena = tex.data[i] / 255;
    rezZelena = tex.data[i+1] / 255;
    rezPlava = tex.data[i+2] / 255;

}
}  



function pripremaTrouglova(vs,fs) {
    let centri = [];
    let normale = [];
    let normaleTemena = []
    for (const v of vs)  {
        normaleTemena.push({x:0,y:0,z:0});
    }
    console.log(normaleTemena.length)

    for(let t= 0; t< fs.length; t++) {
        let a = vs[fs[t][0]];
        let b = vs[fs[t][1]];
        let c = vs[fs[t][2]];
        const centar = {
            x: (a.x + b.x + c.x) / 3,
            y: (a.y + b.y + c.y) / 3,
            z: (a.z + b.z + c.z) / 3,
        }; 
        const str_jedan = oduzimanjevektora(a,b)
        const str_dva = oduzimanjevektora(a,c)
        const normala = vektorski(str_jedan, str_dva);
        

        normaleTemena[fs[t][0]].x += normala.x;
        normaleTemena[fs[t][0]].y += normala.y;
        normaleTemena[fs[t][0]].z += normala.z;
            
         normaleTemena[fs[t][1]].x += normala.x;
        normaleTemena[fs[t][1]].y += normala.y;
        normaleTemena[fs[t][1]].z += normala.z;

        normaleTemena[fs[t][2]].x += normala.x;
        normaleTemena[fs[t][2]].y += normala.y;
        normaleTemena[fs[t][2]].z += normala.z;


        const duz = duzina(normala);
        const jed_norm = normalizacija(normala, duz);

        
        centri.push(centar);
        normale.push(jed_norm);
    }

    for(let i =0;i<normaleTemena.length;i++) {
            let d = duzina(normaleTemena[i]);
        if(d === 0) {
            normaleTemena[i] = {x:0,y:1,z:0};

        } else {
          normaleTemena[i] =   normalizacija(normaleTemena[i],d);
        }
    }
    return {centri,normale,normaleTemena}
}




const materijal = { 
    kambijent: 0.1,
    kdifuzno: 0.9,
    kodsjaj:0.5,
    sjajnost: 128,
    kvadriranja: 7,
} 
console.log(materijal)

// KORAK 14: pod kao mreza POD_N x POD_N kvadrata u ravni y = minY (ispod kengura)

const yPod = minY;
const POD_N = 60;
const podPola = 1.3 * svetlost_model.polupr_R;
{
    const p0 = vs.length, t0 = vts.length;
    for (let j = 0; j <= POD_N; j++) {
        for (let i = 0; i <= POD_N; i++) {
            vs.push({ 
                x: cX - podPola + 2 * podPola * (i) / POD_N, 
                y: yPod, 
                z: cZ - podPola + 2 * podPola * (j) / POD_N });
            vts.push({ 
                u: (i) / POD_N, 
                v: (j) / POD_N });
        }
    }
    const ind = (i, j) => j * (POD_N + 1) + i;
    for (let j = 0; j < POD_N; j++) {
        for (let i = 0; i < POD_N; i++) {
            // redosled temena je izabran tako da normala gleda nagore (+y)
            const a = ind(i, j), b = ind(i, j + 1), c = ind(i + 1, j + 1), d = ind(i + 1, j);
            fs.push([p0 + a, p0 + b, p0 + c]);  fts.push([t0 + a, t0 + b, t0 + c]);
            fs.push([p0 + a, p0 + c, p0 + d]);  fts.push([t0 + a, t0 + c, t0 + d]);
        }
    }
}
const materijalPoda = { kambijent: 0.04, kdifuzno: 0.8, kodsjaj: 0, sjajnost: 16 };   // pod je mat: bez odsjaja (i brze)
let trenutniMaterijal = materijal;
let trenutnaVidljivost = 1;   // KORAK 15
const svetloPoda = new Float32Array(3 * vs.length);   // osvetljenje u temenima poda (r, g, b)
let kamX = new Float32Array(vs.length);
let kamY = new Float32Array(vs.length);
let kamZ = new Float32Array(vs.length);
let ekrX = new Float32Array(vs.length);
let ekrY = new Float32Array(vs.length);


// KORAK 14: tekstura poda - blaga sahovska tabla (linearne vrednosti)
function teksturaPoda(u, v) {
    const s = (Math.floor(u * 12) + Math.floor(v * 12)) % 2;
    if (s === 0) {
        rezCrvena = 0.20;
        rezZelena = 0.19;
        rezPlava = 0.17;
    } else {
        rezCrvena = 0.12;
        rezZelena = 0.115;
        rezPlava = 0.105;

    }
}

const trouglovi = pripremaTrouglova(vs,fs);

let tanX = new Float32Array(brTemenaKengura)
let tanY = new Float32Array(brTemenaKengura)
let tanZ = new Float32Array(brTemenaKengura)
let bitX = new Float32Array(brTemenaKengura)
let bitY = new Float32Array(brTemenaKengura)
let bitZ = new Float32Array(brTemenaKengura)
let tanW = new Float32Array(brTemenaKengura)


let svetloKrznaR = new Float32Array(brTemenaKengura);
let svetloKrznaG = new Float32Array(brTemenaKengura);
let svetloKrznaB = new Float32Array(brTemenaKengura);



let tanTrX = new Float32Array(brTrouglovaKengura);
let tanTrY = new Float32Array(brTrouglovaKengura);
let tanTrZ = new Float32Array(brTrouglovaKengura);

function izracunajTangente() {
    for(let t= 0; t< brTrouglovaKengura; t++) {
        let A = vs[fs[t][0]];
        let B = vs[fs[t][1]];
        let C = vs[fs[t][2]];
        let texA = vts[fts[t][0]];
        let texB = vts[fts[t][1]];
        let texC = vts[fts[t][2]];
       
        const e1x = B.x - A.x;
        const e1y = B.y - A.y;
        const e1z = B.z - A.z;
        const e2x = C.x - A.x;
        const e2y = C.y - A.y;
        const e2z = C.z - A.z;       
        let du1 = texB.u - texA.u ;
        let dv1 = texB.v - texA.v ;
        let du2 = texC.u - texA.u ;
        let dv2 = texC.v - texA.v ;
        let imenilac = (du1 * dv2) - (du2 * dv1);
        if (Math.abs(imenilac) < 1e-12) {
            continue;
        }
        let r = 1/imenilac;
        let TtrouglaX = (dv2 * e1x - dv1 * e2x) * r;
        let TtrouglaY = (dv2 * e1y - dv1 * e2y) * r;
        let TtrouglaZ = (dv2 * e1z - dv1 * e2z) * r;
        let dzT = Math.sqrt(TtrouglaX*TtrouglaX + TtrouglaY*TtrouglaY+TtrouglaZ*TtrouglaZ);
        if(dzT > 0) {
            tanTrX[t] = TtrouglaX/dzT;
            tanTrY[t] = TtrouglaY/dzT;
            tanTrZ[t] = TtrouglaZ/dzT;
        } 
        let BtrouglaX = (du1 * e2x - du2 * e1x) * r;
        let BtrouglaY = (du1 * e2y - du2 * e1y) * r;
        let BtrouglaZ = (du1 * e2z - du2 * e1z) * r;

        for(let k = 0; k<3;k++) {
            const v = fs[t][k];
            tanX[v] += TtrouglaX;
            tanY[v] += TtrouglaY;
            tanZ[v] += TtrouglaZ;
            bitX[v] += BtrouglaX;
            bitY[v] += BtrouglaY;
            bitZ[v] += BtrouglaZ;

        }
    }

    for(let h = 0; h < brTemenaKengura; h++) {
        let N = trouglovi.normaleTemena[h];
        let tx = tanX[h];    
        let ty = tanY[h];    
        let tz = tanZ[h];
        let T = {
            x: tx,
            y: ty,
            z: tz
        };
        let skalar = skalarni(N,T);
        T.x -= N.x * skalar;
        T.y -= N.y * skalar;
        T.z -= N.z * skalar;
        let duz = duzina(T);
         
        T = normalizacija(T,duz);
        tanX[h] = T.x;
        tanY[h] = T.y;
        tanZ[h] = T.z;
       
        let cx = N.y*T.z - N.z*T.y;
        let cy = N.z*T.x - N.x*T.z;
        let cz = N.x*T.y - N.y*T.x;
        let bit = {
            x: bitX[h],
            y: bitY[h],
            z: bitZ[h],
        }
        let c = {
            x: cx,
            y: cy,
            z: cz,
        }
        let znak = skalarni(c,bit);
        if (znak < 0) {
            tanW[h] = -1;
        } else  {
            tanW[h] = 1;
        }
    }
 }








izracunajTangente();
console.log(tanW);





function napraviMapuVisina() {
    for(let o = 0;o<3;o++) {
        let brU = 1024 * Math.pow(2,o);
        let brV = 256  * Math.pow(2,o);
        let jacina = Math.pow(0.5,o);
        let duzi  = new Float32Array(brV * brU)
        for(let k =0;k< duzi.length;k++) {
            duzi[k] = Math.random();
        }

        


        for (let j =0;j <= M-1;j++) {
            
        


        for (let i =0;i <= M-1;i++) {
            let fv = j/M * brV;
            let j0 = Math.floor(fv);
            let j1 = (j0 + 1) % brV;
            let fu = i/M * brU;
            let i0 = Math.floor(fu);
            let i1 = (i0 + 1) % brU;
            let su = fu - i0;
            let sv = fv - j0;
            su  = (su*su)*(3-2*su);

            sv  = (sv*sv)*(3-2*sv);
            let v00 = duzi[j0*brU+i0];
            let v01 = duzi[j0*brU+i1];
            let v11 = duzi[j1*brU+i1];
            let v10 = duzi[j1*brU+i0];
            let gore = v00+su * (v01-v00);
            let dole = v10+su * (v11-v10);
            let vrednost = gore+sv * (dole-gore);
            mapaVisina[j*M+i] += vrednost*jacina;

        }
        }
    }
    }

napraviMapuVisina();





function napraviMapuDlaka() {
    for (let k = 0;k< D*D; k++) {
        let nas = Math.random() * 1;
        if (nas < 0.3) {
            mapaDlaka[k] = 0;

        } else {
            mapaDlaka[k] = 0.4+0.6*Math.random();

        }
    }
}
napraviMapuDlaka()






function osvetliTemenaKrzna() {
    trenutniMaterijal = materijal;
    for (let h = 0;h< brTemenaKengura;h++) {
        trenutnaVidljivost = vidljivost[h];
        osvetliPiksel(
            vs[h].x,
            vs[h].y,
            vs[h].z, 
            trouglovi.normaleTemena[h].x,
            trouglovi.normaleTemena[h].y,
            trouglovi.normaleTemena[h].z,
            tanX[h],
            tanY[h],
            tanZ[h]

        );
        svetloKrznaR[h] = rezultat.r;
        svetloKrznaG[h] = rezultat.g;
        svetloKrznaB[h] = rezultat.b;
    }
}








const velicina = Math.max(maxX - minX, maxY - minY, maxZ - minZ);
let duzinaDlaka = 0.015 * velicina;
let gravOn = false;
let vetarOn = false;

let gravitacija = 0.5 * duzinaDlaka;
let vetar = 0.3*duzinaDlaka;
let kontrolneTacke = [];

let R = 2*velicina;
for(let i = 0; i< 8;i++) {
    let ugao = (i*2*Math.PI)/8;
    let obj = {
        x: cX + R * Math.cos(ugao),
        y: cY + velicina *(0.3+0.4*Math.sin(2*ugao)),
        z: cZ + R * Math.sin(ugao),
        
    }
    kontrolneTacke.push(obj);
}

let kameraSplajn = 0;     // taster C: 0 iskljuceno, 1 po parametru t, 2 konstantnom brzinom
let tipSplajna = 0;
let prikazKrivu = false;
let tau = 0.5;
let splajnT = 0;
let brzinaSplajna = 0.15;


let tackaS = {
    x: 0,
    y: 0,
    z: 0,
}








const LIST_MAX = 4;              // najvise trouglova u listu
const bvhIndeksi = new Int32Array(brTrouglovaKengura);
const bvhCvorovi = [];           // { minx..maxz, levo, desno, start, broj, dubina }

// centri trouglova po osama, kao nizovi brojeva (brze sortiranje)
const centriX = new Float64Array(brTrouglovaKengura);
const centriY = new Float64Array(brTrouglovaKengura);
const centriZ = new Float64Array(brTrouglovaKengura);
// "ravan" zapis stabla za brz obilazak: 6 granica po cvoru + deca + opseg trouglova
let bvhGr, bvhLevo, bvhDesno, bvhStart, bvhBroj;

function napraviBVH() {
    for (let i = 0; i < brTrouglovaKengura; i++) {
        bvhIndeksi[i] = i;
        centriX[i] = trouglovi.centri[i].x; centriY[i] = trouglovi.centri[i].y; centriZ[i] = trouglovi.centri[i].z;
    }
    gradiCvor(0, brTrouglovaKengura, 0);
    const n = bvhCvorovi.length;
    bvhGr = new Float64Array(6 * n);
    bvhLevo = new Int32Array(n); bvhDesno = new Int32Array(n);
    bvhStart = new Int32Array(n); bvhBroj = new Int32Array(n);
    for (let i = 0; i < n; i++) {
        const c = bvhCvorovi[i];
        bvhGr[6*i] = c.minx; bvhGr[6*i+1] = c.miny; bvhGr[6*i+2] = c.minz;
        bvhGr[6*i+3] = c.maxx; bvhGr[6*i+4] = c.maxy; bvhGr[6*i+5] = c.maxz;
        bvhLevo[i] = c.levo; bvhDesno[i] = c.desno; bvhStart[i] = c.start; bvhBroj[i] = c.broj;
    }
    console.log("BVH:", n, "cvorova");
}

function gradiCvor(start, kraj, dubina) {
    const c = { minx: Infinity, miny: Infinity, minz: Infinity,
                maxx: -Infinity, maxy: -Infinity, maxz: -Infinity,
                levo: -1, desno: -1, start, broj: kraj - start, dubina };
    let cminx = Infinity, cminy = Infinity, cminz = Infinity, cmaxx = -Infinity, cmaxy = -Infinity, cmaxz = -Infinity;
    let minx = Infinity, miny = Infinity, minz = Infinity, maxx = -Infinity, maxy = -Infinity, maxz = -Infinity;
    for (let i = start; i < kraj; i++) {
        const t = bvhIndeksi[i];
        for (let k = 0; k < 3; k++) {
            const v = vs[fs[t][k]];
            if (v.x < minx) minx = v.x;  if (v.x > maxx) maxx = v.x;
            if (v.y < miny) miny = v.y;  if (v.y > maxy) maxy = v.y;
            if (v.z < minz) minz = v.z;  if (v.z > maxz) maxz = v.z;
        }
        const x = centriX[t], y = centriY[t], z = centriZ[t];
        if (x < cminx) cminx = x;  if (x > cmaxx) cmaxx = x;
        if (y < cminy) cminy = y;  if (y > cmaxy) cmaxy = y;
        if (z < cminz) cminz = z;  if (z > cmaxz) cmaxz = z;
    }
    c.minx = minx; c.miny = miny; c.minz = minz; c.maxx = maxx; c.maxy = maxy; c.maxz = maxz;
    const id = bvhCvorovi.length;
    bvhCvorovi.push(c);
    if (kraj - start <= LIST_MAX) return id;        // list

    // podela po najduzoj osi, na medijani centara
    const ex = cmaxx - cminx, ey = cmaxy - cminy, ez = cmaxz - cminz;
    const kljuc = (ex >= ey && ex >= ez) ? centriX : (ey >= ez ? centriY : centriZ);
    const deo = Array.from(bvhIndeksi.subarray(start, kraj)).sort((p, q) => kljuc[p] - kljuc[q]);
    bvhIndeksi.set(deo, start);
    const sredina = (start + kraj) >> 1;
    c.levo = gradiCvor(start, sredina, dubina + 1);
    c.desno = gradiCvor(sredina, kraj, dubina + 1);
    c.broj = 0;                                     // unutrasnji cvor nema svoje trouglove
    return id;
}
napraviBVH();

const stat = { zraka: 0, cvorova: 0, testova: 0 };

function zrakKvadar(ci, ox, oy, oz, ix, iy, iz, tmax) {
    const g = 6 * ci;
    let t1 = (bvhGr[g] - ox) * ix, t2 = (bvhGr[g+3] - ox) * ix;
    let tmin = t1 < t2 ? t1 : t2, tmx = t1 < t2 ? t2 : t1;
    t1 = (bvhGr[g+1] - oy) * iy; t2 = (bvhGr[g+4] - oy) * iy;
    if (t1 > t2) { const p = t1; t1 = t2; t2 = p; }
    if (t1 > tmin) tmin = t1;
    if (t2 < tmx) tmx = t2;
    t1 = (bvhGr[g+2] - oz) * iz; t2 = (bvhGr[g+5] - oz) * iz;
    if (t1 > t2) { const p = t1; t1 = t2; t2 = p; }
    if (t1 > tmin) tmin = t1;
    if (t2 < tmx) tmx = t2;
    return tmx >= (tmin > 0 ? tmin : 0) && tmin <= tmax;
}

// presek zraka i trougla (Meler-Trumbore). Vraca t ili -1.
function zrakTrougao(t, ox, oy, oz, dx, dy, dz) {
    stat.testova++;
    const A = vs[fs[t][0]], B = vs[fs[t][1]], C = vs[fs[t][2]];
    const e1x = B.x - A.x, e1y = B.y - A.y, e1z = B.z - A.z;
    const e2x = C.x - A.x, e2y = C.y - A.y, e2z = C.z - A.z;
    const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x;
    const det = e1x * px + e1y * py + e1z * pz;
    if (Math.abs(det) < 1e-12) return -1;           // zrak paralelan sa trouglom
    const inv = 1 / det;
    const sx = ox - A.x, sy = oy - A.y, sz = oz - A.z;
    const u = (sx * px + sy * py + sz * pz) * inv;
    if (u < 0 || u > 1) return -1;
    const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x;
    const v = (dx * qx + dy * qy + dz * qz) * inv;
    if (v < 0 || u + v > 1) return -1;
    return (e2x * qx + e2y * qy + e2z * qz) * inv;
}

const stekBVH = new Int32Array(64);
function presekBVH(ox, oy, oz, dx, dy, dz, tmin, tmax, bilo_koji) {
    stat.zraka++;
    const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz;
    let vrh = 0, najbolji = -1, najboljiT = tmax;
    stekBVH[vrh++] = 0;
    while (vrh > 0) {
        const ci = stekBVH[--vrh];
        stat.cvorova++;
        if (!zrakKvadar(ci, ox, oy, oz, ix, iy, iz, najboljiT)) continue;   // promasen kvadar -> preskoci podstablo
        if (bvhLevo[ci] < 0) {                                           // list: testiraj trouglove
            for (let i = bvhStart[ci]; i < bvhStart[ci] + bvhBroj[ci]; i++) {
                const t = zrakTrougao(bvhIndeksi[i], ox, oy, oz, dx, dy, dz);
                if (t > tmin && t < najboljiT) {
                    najboljiT = t; najbolji = bvhIndeksi[i];
                    if (bilo_koji) return { t, trougao: najbolji };
                }
            }
        } else {
            stekBVH[vrh++] = bvhLevo[ci];
            stekBVH[vrh++] = bvhDesno[ci];
        }
    }
    return najbolji >= 0 ? { t: najboljiT, trougao: najbolji } : null;
}

function presekBezStrukture(ox, oy, oz, dx, dy, dz, tmin, tmax) {
    for (let t = 0; t < brTrouglovaKengura; t++) {
        const s = zrakTrougao(t, ox, oy, oz, dx, dy, dz);
        if (s > tmin && s < tmax) return true;
    }
    return false;
}

let senke_zraci = true;   // taster R
const vidljivost = new Float32Array(vs.length).fill(1);
function izracunajVidljivost() {
    const S = svetlost_model.pozicija;
    const eps = 0.002 * velicina;           // pomeraj duz normale, protiv "akni senke"
    for (let i = 0; i < brTemenaKengura; i++) {
        const P = vs[i], N = trouglovi.normaleTemena[i];
        if (N.x * (S.x - P.x) + N.y * (S.y - P.y) + N.z * (S.z - P.z) <= 0) { vidljivost[i] = 1; continue; }
        const ox = P.x + N.x * eps, oy = P.y + N.y * eps, oz = P.z + N.z * eps;
        vidljivost[i] = senkeSvetlo(ox,oy,oz,i);
    }
}

function smerIzKamere(px, py) {
    const xn = (px + 0.5) / img.width * 2 - 1;
    const yn = 1 - (py + 0.5) / img.height * 2;
    let x = xn / f, y = yn / f, z = 1;
    // wTc rotira prvo za -yaw pa za -pitch; inverz: prvo vrati nagib, pa skretanje
    let c = Math.cos(-cam.pitch), s = Math.sin(-cam.pitch);
    [y, z] = [y * c + z * s, -y * s + z * c];
    c = Math.cos(-cam.yaw); s = Math.sin(-cam.yaw);
    [x, z] = [x * c - z * s, x * s + z * c];
    return { x, y, z };
}

function senkeZracimaNaPodu() {
    const S = svetlost_model.pozicija;
    const k = bvhCvorovi[0];
    let fminx = Infinity, fmaxx = -Infinity, fminz = Infinity, fmaxz = -Infinity;
    for (let i = 0; i < 8; i++) {
        const x = i & 1 ? k.maxx : k.minx, y = i & 2 ? k.maxy : k.miny, z = i & 4 ? k.maxz : k.minz;
        if (y >= S.y) { fminx = -Infinity; fmaxx = Infinity; fminz = -Infinity; fmaxz = Infinity; break; }
        const s = (yPod - S.y) / (y - S.y);
        const X = S.x + (x - S.x) * s, Z = S.z + (z - S.z) * s;
        fminx = Math.min(fminx, X); fmaxx = Math.max(fmaxx, X);
        fminz = Math.min(fminz, Z); fmaxz = Math.max(fmaxz, Z);
    }
    const cp = Math.cos(-cam.pitch), sp = Math.sin(-cam.pitch);
    const cy = Math.cos(-cam.yaw), sy = Math.sin(-cam.yaw);
    for (let py = 0; py < img.height; py++) {
        const yn = (1 - (py + 0.5) / img.height * 2) / f;
        for (let px = 0; px < img.width; px++) {
            const i = py * img.width + px;
            if (matBuff[i] !== 1) continue;
            const xn = ((px + 0.5) / img.width * 2 - 1) / f;
            const y1 = yn * cp + sp, z1 = -yn * sp + cp;
            const dx = xn * cy - z1 * sy, dz = xn * sy + z1 * cy, dy = y1;
            if (dy >= 0) continue;
            const t = (yPod - cam.y) / dy;
            const X = cam.x + t * dx, Z = cam.z + t * dz;
            if (X < fminx || X > fmaxx || Z < fminz || Z > fmaxz) continue;   
            const Y = yPod + 1e-4;
            if (presekBVH(X, Y, Z, S.x - X, S.y - Y, S.z - Z, 1e-6, 1, true)) {
                img.data[4*i] *= TAMA_SENKE;
                img.data[4*i+1] *= TAMA_SENKE;
                img.data[4*i+2] *= TAMA_SENKE;
            }
        }
    }
}

function izracunajSenkePoda() {
 const S = svetlost_model.pozicija;
    const k = bvhCvorovi[0];
    let fminx = Infinity, fmaxx = -Infinity, fminz = Infinity, fmaxz = -Infinity;
    
    for (let i = 0; i < 8; i++) {
        const x = i & 1 ? k.maxx : k.minx, 
              y = i & 2 ? k.maxy : k.miny, 
              z = i & 4 ? k.maxz : k.minz;
        

        if (y >= S.y) { 
            fminx = -Infinity; 
            fmaxx = Infinity; 
            fminz = -Infinity; 
            fmaxz = Infinity; break; }

        const s = (yPod - S.y) / (y - S.y);
        const X = S.x + (x - S.x) * s, Z = S.z + (z - S.z) * s;
        fminx = Math.min(fminx, X); fmaxx = Math.max(fmaxx, X);
        fminz = Math.min(fminz, Z); fmaxz = Math.max(fmaxz, Z);
    }
    // KORAK 25: na terenu senka pada i blize objektu nego na ravni poda
    fminx = Math.min(fminx, k.minx); fmaxx = Math.max(fmaxx, k.maxx);
    fminz = Math.min(fminz, k.minz); fmaxz = Math.max(fmaxz, k.maxz);
    fminx-= (3*svetlost_model.disk_R)
    fminz-= (3*svetlost_model.disk_R)
    fmaxx+= (3*svetlost_model.disk_R)
    fmaxz+= (3*svetlost_model.disk_R)
    const texSize = (2*podPola) / N;
    const iMin = Math.min(N-1, Math.max(0,Math.floor((fminx - (cX - podPola))/ texSize)));
    const iMax = Math.min(N-1,Math.max(0,Math.ceil((fmaxx - (cX - podPola)) / texSize)));
    const jMin = Math.min(N-1, Math.max(0,Math.floor((fminz - (cZ - podPola))/ texSize)));
    const jMax = Math.min(N-1,Math.max(0,Math.ceil((fmaxz - (cZ - podPola)) / texSize)));
    senkePoda.fill(1);
    for (let j = jMin; j<= jMax; j++) {
        for (let i = iMin; i <= iMax;i++) {
               const x = (cX - podPola) + (i+0.5) * texSize;
               const z = (cZ - podPola) + (j+0.5) * texSize;
               const y = yPod + visinaTexela[j*N + i];
               senkePoda[j*N + i ] = senkeSvetlo (x,y,z,j*N + i);
        }
    }
   }

function uporediBrzinu() {
    const S = svetlost_model.pozicija, eps = 0.002 * velicina;
    let t0 = performance.now();
    stat.testova = 0;
    let saBVH = 0;
    for (let i = 0; i < brTemenaKengura; i++) {
        const P = vs[i], N = trouglovi.normaleTemena[i];
        const ox = P.x + N.x * eps, oy = P.y + N.y * eps, oz = P.z + N.z * eps;
        if (presekBVH(ox, oy, oz, S.x - ox, S.y - oy, S.z - oz, 1e-6, 1, true)) saBVH++;
    }
    const msBVH = performance.now() - t0, testBVH = stat.testova;
    t0 = performance.now();
    stat.testova = 0;
    let bez = 0;
    for (let i = 0; i < brTemenaKengura; i++) {
        const P = vs[i], N = trouglovi.normaleTemena[i];
        const ox = P.x + N.x * eps, oy = P.y + N.y * eps, oz = P.z + N.z * eps;
        if (presekBezStrukture(ox, oy, oz, S.x - ox, S.y - oy, S.z - oz, 1e-6, 1)) bez++;
    }
    const msBez = performance.now() - t0;
    console.log(`BVH: ${testBVH} testova, ${msBVH.toFixed(1)} ms | bez strukture: ${stat.testova} testova, ${msBez.toFixed(1)} ms | u senci: ${saBVH} / ${bez}`);
    return { testBVH, msBVH, testBez: stat.testova, msBez, saBVH, bez };
}

// prikaz BVH kvadara Brezenhamovim linijama (taster B menja dubinu, 0 = iskljuceno)
let bvhDubina = 0;
function nacrtajBVH() {
    for (const c of bvhCvorovi) {
        if (c.dubina !== bvhDubina - 1) continue;
        const t = [];
        for (let k = 0; k < 8; k++) {
            t.push(wTc({ x: k & 1 ? c.maxx : c.minx, y: k & 2 ? c.maxy : c.miny, z: k & 4 ? c.maxz : c.minz }));
        }
        const ivice = [[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
        for (const [p, q] of ivice) {
            if (t[p].z < NEAR || t[q].z < NEAR) continue;
            drawLine(screen(project(t[p])), screen(project(t[q])));
        }
    }
}


function izracunajSvetlinu(tacka, normala) {
            const L = oduzimanjevektora(tacka, svetlost_model.pozicija);

            const d = duzina(L);
            const n = normalizacija(L,d);
            const V = oduzimanjevektora(tacka, cam);
            const vd = duzina(V) 
            const v = normalizacija(V,vd);
            const H = sabiranjevektora(v,n);
            const hd = duzina(H);
            const h = normalizacija(H,hd);
            const difuse = Math.max(0,skalarni(normala,n));
            let odsjaj = 0;
            if(difuse > 0) {
                odsjaj = Math.pow(Math.max(0,skalarni(normala,h)),materijal.sjajnost);
            }
            const slabljenje = Math.min(1, 1/ (svetlost_model.c1 + svetlost_model.c2*d + svetlost_model.c3*d*d))
            
    const dif = Math.min(1, materijal.kambijent+materijal.kdifuzno * slabljenje * difuse);
    const spec = slabljenje * materijal.kodsjaj * odsjaj;
    return {dif,spec};
}


const rezultat = { r: 0, g: 0, b: 0, sr: 0, sg: 0, sb: 0 };
function osvetliPiksel(px, py, pz, nx, ny, nz,tX,tY,tZ) {
    const dn = Math.sqrt(nx*nx + ny*ny + nz*nz);
    nx /= dn; ny /= dn; nz /= dn;
    let vx = cam.x - px, vy = cam.y - py, vz = cam.z - pz;
    const dv = Math.sqrt(vx*vx + vy*vy + vz*vz);
    vx /= dv; vy /= dv; vz /= dv;

    rezultat.r = rezultat.g = rezultat.b = trenutniMaterijal.kambijent;
    rezultat.sr = rezultat.sg = rezultat.sb = 0;
    dodajSvetlo(svetlost_model, px, py, pz, nx, ny, nz, vx, vy, vz,tX, tY, tZ);
    if (drugo_svetlo.ukljuceno) dodajSvetlo(drugo_svetlo, px, py, pz, nx, ny, nz, vx, vy, vz,tX,tY,tZ);
}
function dodajSvetlo(s, px, py, pz, nx, ny, nz, vx, vy, vz, tX, tY, tZ) {
    

    let lx = s.pozicija.x - px, ly = s.pozicija.y - py, lz = s.pozicija.z - pz;
    const d = Math.sqrt(lx*lx + ly*ly + lz*lz);
    lx /= d; ly /= d; lz /= d;
    let kk;
    kk = (kaiaKej > 0 && trenutniMaterijal===materijal) ?  true :  false;
    const difuse = nx*lx + ny*ly + nz*lz;
    let samoSenka = 1;

    let difuzno = difuse;
    if(kk) {


        let TL = tX*lx+tY*ly+tZ*lz;
        difuzno = Math.max(0,difuse)/2 + (Math.sqrt(Math.max(0,1 - TL*TL)))/2;
        samoSenka = 0.25+ 0.75*difuse;
        
        if(samoSenka <= 0) {
            return;
        }
    } else {
        if (difuse <= 0) {

        
        return; 
        }
    }
    let faktorRef = 1;

    if(svetlost_model === s && svetlost_model.reflektor === true)  {
     const cosAlpha = -(lx *s.pravac.x + ly * s.pravac.y + lz * s.pravac.z);
        if(cosAlpha < s.kosSpolja)  {
            return;
        }
    let prelaz = (cosAlpha - s.kosSpolja) / (s.kosUnutra - s.kosSpolja)
        if (prelaz > 1) {
            prelaz = 1;
        } 
    let stepen = 1;
    prelaz = prelaz*prelaz*(3-2*prelaz);

        for (let i =0;i< s.e;i++) {
            stepen*=cosAlpha;
        }    
        faktorRef = prelaz* stepen;

    }
    // tacka okrenuta od svetla
    let odsjaj = 0, odsjaj2 = 0;
    if (trenutniMaterijal.kodsjaj > 0) {        
        let promenljivaOdsjaja;
        let hx = lx + vx, hy = ly + vy, hz = lz + vz;
        const dh = Math.sqrt(hx*hx + hy*hy + hz*hz);
        hx /= dh; hy /= dh; hz /= dh
        if(kk && kaiaKej === 2) {
            // KORAK 21b: dva odsjaja sa tangentama pomerenim duz normale (Scheuermann 2004)
            const s1 = 0.12 + 0.15*pomerajDlake, s2 = -0.12 + 0.15*pomerajDlake;
            let ax = tX + s1*nx, ay = tY + s1*ny, az = tZ + s1*nz;
            let bx = tX + s2*nx, by = tY + s2*ny, bz = tZ + s2*nz;
            const d1 = Math.sqrt(ax*ax + ay*ay + az*az) || 1, d2 = Math.sqrt(bx*bx + by*by + bz*bz) || 1;
            const TH1 = (ax*hx + ay*hy + az*hz) / d1, TH2 = (bx*hx + by*hy + bz*hz) / d2;
            promenljivaOdsjaja = Math.sqrt(Math.max(0, 1 - TH1*TH1));
            let p2 = Math.sqrt(Math.max(0, 1 - TH2*TH2));
            for (let i = 0; i < trenutniMaterijal.kvadriranja - 2; i++) p2 *= p2;   // siri odsjaj
            odsjaj2 = 0.5 * p2;
        } else if(kk) {
            let TH = tX*hx+tY*hy+tZ*hz;
            promenljivaOdsjaja = Math.sqrt(Math.max(0,1-TH*TH));
        } else {

        promenljivaOdsjaja = Math.max(0,nx*hx + ny*hy + nz*hz);    
        }
        for (let i = 0; i < trenutniMaterijal.kvadriranja; i++) {
        promenljivaOdsjaja *= promenljivaOdsjaja;
    } 
        odsjaj = promenljivaOdsjaja;
    }
    const slabljenje = s.jacina * Math.min(1, 1 / (s.c1 + s.c2*d + s.c3*d*d)) * faktorRef; 

        // f_att (knjiga, str. 131)

    const vid = (s === svetlost_model) ? trenutnaVidljivost : 1;
    const kd = trenutniMaterijal.kdifuzno * slabljenje * difuzno * vid * samoSenka;
    // koza ispod krzna (taster F) se gotovo ne vidi, pa ni njen odsjaj ne sme da "probija" kroz dlake
    const kozaPodKrznom = (krzno && trenutniMaterijal === materijal) ? 0.25 : 1;
    const ks = trenutniMaterijal.kodsjaj * slabljenje * odsjaj * vid * samoSenka * (kk ? 0.3 : 1) * kozaPodKrznom;
    rezultat.r += kd * s.boja.r;
    rezultat.g += kd * s.boja.g;
    rezultat.b += kd * s.boja.b;
    if (kk) {
        // odsjaj dlake: pola boje svetla, pola boje dlake (manje "metalno"); drugi odsjaj je u boji dlake
        const ks2 = trenutniMaterijal.kodsjaj * slabljenje * odsjaj2 * vid * samoSenka;
        rezultat.sr += s.boja.r * (ks * (0.5 + 0.5 * rezCrvena) + ks2 * 1.5 * rezCrvena);
        rezultat.sg += s.boja.g * (ks * (0.5 + 0.5 * rezZelena) + ks2 * 1.5 * rezZelena);
        rezultat.sb += s.boja.b * (ks * (0.5 + 0.5 * rezPlava) + ks2 * 1.5 * rezPlava);
    } else {
        rezultat.sr += ks * s.boja.r;
        rezultat.sg += ks * s.boja.g;
        rezultat.sb += ks * s.boja.b;
    }
}





let senke_proj = false;  // taster P (od koraka 15 podrazumevano iskljucene - koriste se zraci)
const TAMA_SENKE = 0.45;
function nacrtajProjektivneSenke() {
    const S = svetlost_model.pozicija;
    maskaSenke.fill(0);
    for (let t = 0; t < brTrouglovaKengura; t++) {
        // trouglovi okrenuti od svetla daju istu senku, pa ih preskacemo
        const cen = trouglovi.centri[t], nor = trouglovi.normale[t];
        if (!nor) continue;
        if (nor.x * (S.x - cen.x) + nor.y * (S.y - cen.y) + nor.z * (S.z - cen.z) <= 0) continue;
        const f = fs[t];
        const p = [];
        let ok = true;
        for (let k = 0; k < 3; k++) {
            const v = vs[f[k]];
            if (v.y >= S.y) { ok = false; break; }    // teme iznad svetla nema senku na podu
            const s = (yPod - S.y) / (v.y - S.y);
            p.push(wTc({ x: S.x + (v.x - S.x) * s, y: yPod, z: S.z + (v.z - S.z) * s }));
        }
        if (!ok) continue;
        for (const deo of iseciBliskomRavni(p[0], p[1], p[2])) {
            upisiUMasku(screen(project(deo[0])), screen(project(deo[1])), screen(project(deo[2])));
        }
    }
    // zatamni piksele poda koji su u maski
    for (let i = 0; i < maskaSenke.length; i++) {
        if (maskaSenke[i] === 1 && matBuff[i] === 1) {
            img.data[4*i] *= TAMA_SENKE;
            img.data[4*i+1] *= TAMA_SENKE;
            img.data[4*i+2] *= TAMA_SENKE;
        }
    }
}

// isto odsecanje kao u frame(), samo za x, y, z (vraca 0, 1 ili 2 trougla)
function iseciBliskomRavni(a, b, c) {
    if (a.z >= NEAR && b.z >= NEAR && c.z >= NEAR) return [[a, b, c]];
    const arr = [a, b, c], pol = [];
    for (let i = 0; i < 3; i++) {
        const p = arr[i], q = arr[(i + 1) % 3];
        if (p.z >= NEAR) pol.push(p);
        if ((p.z >= NEAR) !== (q.z >= NEAR)) {
            const t = (NEAR - p.z) / (q.z - p.z);
            pol.push({ x: p.x + t * (q.x - p.x), y: p.y + t * (q.y - p.y), z: NEAR });
        }
    }
    if (pol.length < 3) return [];
    if (pol.length === 3) return [[pol[0], pol[1], pol[2]]];
    return [[pol[0], pol[1], pol[2]], [pol[0], pol[2], pol[3]]];
}

// rasterizacija trougla samo u masku: dovoljno je da piksel pripada trouglu,
// jer i senka i pod leze u istoj ravni (dubinski test nije potreban)
function upisiUMasku(a, b, c) {
    let minx = Math.max(0, Math.floor(Math.min(a.x, b.x, c.x)));
    let maxx = Math.min(img.width - 1, Math.ceil(Math.max(a.x, b.x, c.x)));
    let miny = Math.max(0, Math.floor(Math.min(a.y, b.y, c.y)));
    let maxy = Math.min(img.height - 1, Math.ceil(Math.max(a.y, b.y, c.y)));
    for (let y = miny; y <= maxy; y++) {
        for (let x = minx; x <= maxx; x++) {
            const px = x + 0.5, py = y + 0.5;
            const w0 = (c.x - b.x) * (py - b.y) - (c.y - b.y) * (px - b.x);
            const w1 = (a.x - c.x) * (py - c.y) - (a.y - c.y) * (px - c.x);
            const w2 = (b.x - a.x) * (py - a.y) - (b.y - a.y) * (px - a.x);
            if ((w0 >= 0 && w1 >= 0 && w2 >= 0) || (w0 <= 0 && w1 <= 0 && w2 <= 0)) {
                maskaSenke[y * img.width + x] = 1;
            }
        }
    }
}

function nacrtajSvetlo(svetlo) {
      const svetloCam = wTc(svetlo.pozicija);
      const cr = 255 * Math.min(1, svetlo.boja.r), cg = 255 * Math.min(1, svetlo.boja.g), cb = 255 * Math.min(1, svetlo.boja.b);
            if (svetloCam.z < NEAR) {
                return;
            }
           const s = screen(project(svetloCam));
            for (let dx =-3; dx<=3;dx++) {
                for(let dy = -3;dy<=3;dy++)
                {
                    const px = Math.round(s.x+dx);
                    const py = Math.round(s.y+dy);
                    if(px < 0 || px >= img.width || py < 0 || py >= img.height) {
                        continue;
                    } 
                    const ind = py * img.width + px;
                    if(svetloCam.z < zBuff[ind]) {
                        setPixel(px,py,cr,cg,cb);
                    } 
                }
            }    
}

function popunjavanje(obj,teme) {
        obj.x = (teme.x*f/teme.z +1) / 2* img.width;
        obj.y = (1 - (teme.y*f/teme.z +1) / 2) * img.height;
        obj.z =  teme.z
        obj.u = teme.u;
        obj.v = teme.v;
        obj.wx = teme.wx;
        obj.wy = teme.wy;
        obj.wz = teme.wz;
        obj.nx = teme.nx;
        obj.ny = teme.ny; 
        obj.nz = teme.nz; 
        obj.vid = teme.vid;
        obj.lr = teme.lr;
        obj.lg = teme.lg; 
        obj.lb = teme.lb;
        obj.tx = teme.tx;
        obj.ty = teme.ty;
        obj.tz = teme.tz;
        obj.tw = teme.tw;
}

function upisivanjeuObj(obj,i,uv) {
    obj.x = ekrX[i];
    obj.y = ekrY[i];
    obj.z = kamZ[i];
    obj.u = uv.u;
    obj.v = uv.v;
    obj.wx = vs[i].x;
    obj.wy = vs[i].y;
    obj.wz = vs[i].z;
    obj.nx = trouglovi.normaleTemena[i].x;
    obj.ny = trouglovi.normaleTemena[i].y;
    obj.nz = trouglovi.normaleTemena[i].z;
    obj.vid = vidljivost[i];
    obj.lr = svetloPoda[3*i];
    obj.lg = svetloPoda[3*i+1];
    obj.lb = svetloPoda[3*i+2];
    if (i >= brTemenaKengura) {
        obj.tx = 0;
        obj.ty = 0;
        obj.tz = 0;
        obj.tw = 0;

    } else {

    
    obj.tx = tanX[i];
    obj.ty = tanY[i];
    obj.tz = tanZ[i];
    obj.tw = tanW[i];
        }
}




// =====================================================================================
// ZAVRSNI DEO: optimizacije, peraja (22b), Bezjeovi pramenovi (23),
// kamera po splajnu (24), teren kao Bezjeova povrs (25), meni (Tab)
// =====================================================================================

// ---------- zajednicko ----------
const opseg = { lo: 0, hi: 0 };
function suziOpseg(A, B, C, py) {   // presek reda sa poluravni A*x + B*y + C >= 0 (x je centar piksela)
    const r = B * py + C;
    if (A > 0) { const g = Math.ceil(-r / A - 0.5); if (g > opseg.lo) opseg.lo = g; }
    else if (A < 0) { const g = Math.floor(-r / A - 0.5); if (g < opseg.hi) opseg.hi = g; }
    else if (r < 0) opseg.hi = opseg.lo - 1;
}
const lin255 = new Float32Array(256);
for (let i = 0; i < 256; i++) lin255[i] = i / 255;
const POZADINA_PAK = (255 << 24) | (16 << 16) | (16 << 8) | 16;
const DM = D - 1;

let optKrzno = true;          // taster O: brzi rasterizer, LOD ljuski, kes senki
let peraja = true;            // taster U: peraja (fins) na obrisu
let pomerajDlake = 0;         // KORAK 21b: pomeraj odsjaja iz mape visina (postavlja fillTriangle)
const liceT = new Uint8Array(brTrouglovaKengura);   // 1 = trougao kengura okrenut ka kameri
let trKrzno = null;           // 1 = trougao ima krzno (maska iz teksture)
let efLjuski = 16;            // broj ljuski posle LOD-a
let zMinKengura = 1;          // najbliza dubina kengura u ovom frejmu
let kCosY = 1, kSinY = 0, kCosP = 1, kSinP = 0;     // rotacija kamere za ovaj frejm

// vremena po fazama (ms): "vremena" je usrednjeno za prikaz, "poslednja" su sirove vrednosti
const vremena = { senke: 0, telo: 0, krzno: 0, pramenovi: 0, ostalo: 0, ukupno: 0 };
const poslednja = { senke: 0, telo: 0, krzno: 0, pramenovi: 0, ostalo: 0, ukupno: 0 };
function zabeleziVreme(kljuc, ms) {
    poslednja[kljuc] = ms;
    vremena[kljuc] = vremena[kljuc] === 0 ? ms : vremena[kljuc] * 0.85 + ms * 0.15;
}

// kamera -> pomocna tacka (bez pravljenja novih objekata)
const kt = { x: 0, y: 0, z: 0, sx: 0, sy: 0 };
function uKameru(x, y, z) {
    x -= cam.x; y -= cam.y; z -= cam.z;
    const x0 = x * kCosY + z * kSinY;
    const z1 = -x * kSinY + z * kCosY;
    kt.x = x0;
    kt.y = y * kCosP - z1 * kSinP;
    kt.z = y * kSinP + z1 * kCosP;
    if (kt.z >= NEAR) {
        kt.sx = (kt.x * f / kt.z + 1) / 2 * img.width;
        kt.sy = (1 - (kt.y * f / kt.z + 1) / 2) * img.height;
    }
}

// ---------- kes senki: preracunava se samo kada se nesto vezano za svetlo promeni ----------
let kesPotpis = "";
let senkeIzKesa = false;
function potpisSvetla() {
    const p = svetlost_model.pozicija;
    return [p.x.toFixed(4), p.y.toFixed(4), p.z.toFixed(4), svetlost_model.nijansa, svetlost_model.zasicenost,
        drugo_svetlo.ukljuceno, svetlost_model.reflektor, svetlost_model.ugaoSpolja, senke_zraci,
        svetlost_model.disk_R, svetlost_model.uzorci, svetlost_model.adapt_uzork, rezimTerena].join("|");
}

// ---------- maska krzna po trouglu (oci, nos i kandze su tamni u teksturi) ----------
function svetlinaTeksture(u, v) {
    let x = Math.floor(u * tex.width), y = Math.floor((1 - v) * tex.height);
    x = Math.max(0, Math.min(tex.width - 1, x));
    y = Math.max(0, Math.min(tex.height - 1, y));
    const i = (y * tex.width + x) * 4;
    return dekod[tex.data[i]] + dekod[tex.data[i + 1]] + dekod[tex.data[i + 2]];
}
function napraviMaskuKrzna() {
    trKrzno = new Uint8Array(brTrouglovaKengura);
    for (let t = 0; t < brTrouglovaKengura; t++) {
        const a = vts[fts[t][0]], b = vts[fts[t][1]], c = vts[fts[t][2]];
        let ima = svetlinaTeksture((a.u + b.u + c.u) / 3, (a.v + b.v + c.v) / 3) >= 0.05;
        for (const p of [a, b, c]) if (svetlinaTeksture(p.u, p.v) >= 0.05) ima = true;
        trKrzno[t] = ima ? 1 : 0;
    }
}

// =====================================================================================
// OPTIMIZACIJA KRZNA: brzi rasterizer ljuske
//  - za svaki red racuna se tacan opseg piksela unutar trougla (nema praznih provera),
//  - sve velicine se inkrementalno povecavaju duz reda (sabiranje umesto mnozenja),
//  - tekstura se cita direktno, bez poziva funkcije,
//  - trouglovi bez krzna (maska) se preskacu u frame-u.
// Rezultat je isti kao kod osnovne fillLjuska (proveravano poredjenjem slika).
// =====================================================================================
function fillLjuskaBrzo(i0, i1, i2, auv, buv, cuv, h, koren, alfa, pozadina, lut, razmera) {
    const az = ljKamz[i0], bz = ljKamz[i1], cz = ljKamz[i2];
    if (az < NEAR || bz < NEAR || cz < NEAR) return;
    const e1x = ljKamx[i1] - ljKamx[i0], e1y = ljKamy[i1] - ljKamy[i0], e1z = bz - az;
    const e2x = ljKamx[i2] - ljKamx[i1], e2y = ljKamy[i2] - ljKamy[i1], e2z = cz - bz;
    if ((e1y * e2z - e1z * e2y) * ljKamx[i0] + (e1z * e2x - e1x * e2z) * ljKamy[i0] + (e1x * e2y - e1y * e2x) * az > 0) return;

    const ax = ljEkrx[i0], ay = ljEkry[i0], bx = ljEkrx[i1], by = ljEkry[i1], cx = ljEkrx[i2], cy = ljEkry[i2];
    const W = img.width;
    const minX = Math.max(0, Math.floor(Math.min(ax, bx, cx))), maxX = Math.min(W - 1, Math.ceil(Math.max(ax, bx, cx)));
    const minY = Math.max(0, Math.floor(Math.min(ay, by, cy))), maxY = Math.min(img.height - 1, Math.ceil(Math.max(ay, by, cy)));
    if (minX > maxX || minY > maxY) return;
    let povrs = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (povrs === 0) return;
    // ivicne funkcije w = A*x + B*y + C (iste kao w0, w1 i w2 u fillTriangle)
    let A0 = by - cy, B0 = cx - bx, C0 = (cy - by) * bx - (cx - bx) * by;
    let A1 = cy - ay, B1 = ax - cx, C1 = (ay - cy) * cx - (ax - cx) * cy;
    let A2 = ay - by, B2 = bx - ax, C2 = (by - ay) * ax - (bx - ax) * ay;
    if (povrs < 0) {
        A0 = -A0; B0 = -B0; C0 = -C0; A1 = -A1; B1 = -B1; C1 = -C1; A2 = -A2; B2 = -B2; C2 = -C2; povrs = -povrs;
    }
    const inv = 1 / povrs;
    const iza = 1 / az, izb = 1 / bz, izc = 1 / cz;
    // velicina Q je linearna u ekranu: Q = (w0*Qa + w1*Qb + w2*Qc) / povrs
    // pa je dQ/dx = (A0*Qa + A1*Qb + A2*Qc) / povrs, i slicno za dQ/dy i slobodan clan
    const ua = auv.u * iza, ub = buv.u * izb, uc = cuv.u * izc;
    const va = auv.v * iza, vb = buv.v * izb, vc = cuv.v * izc;
    const ra = svetloKrznaR[i0] * iza, rb = svetloKrznaR[i1] * izb, rc = svetloKrznaR[i2] * izc;
    const ga = svetloKrznaG[i0] * iza, gb = svetloKrznaG[i1] * izb, gc = svetloKrznaG[i2] * izc;
    const ba = svetloKrznaB[i0] * iza, bb = svetloKrznaB[i1] * izb, bc = svetloKrznaB[i2] * izc;
    const dxD = (A0 * az + A1 * bz + A2 * cz) * inv, dyD = (B0 * az + B1 * bz + B2 * cz) * inv, cD = (C0 * az + C1 * bz + C2 * cz) * inv;
    const dxI = (A0 * iza + A1 * izb + A2 * izc) * inv, dyI = (B0 * iza + B1 * izb + B2 * izc) * inv, cI = (C0 * iza + C1 * izb + C2 * izc) * inv;
    const dxU = (A0 * ua + A1 * ub + A2 * uc) * inv, dyU = (B0 * ua + B1 * ub + B2 * uc) * inv, cU = (C0 * ua + C1 * ub + C2 * uc) * inv;
    const dxV = (A0 * va + A1 * vb + A2 * vc) * inv, dyV = (B0 * va + B1 * vb + B2 * vc) * inv, cV = (C0 * va + C1 * vb + C2 * vc) * inv;
    const dxR = (A0 * ra + A1 * rb + A2 * rc) * inv, dyR = (B0 * ra + B1 * rb + B2 * rc) * inv, cR = (C0 * ra + C1 * rb + C2 * rc) * inv;
    const dxG = (A0 * ga + A1 * gb + A2 * gc) * inv, dyG = (B0 * ga + B1 * gb + B2 * gc) * inv, cG = (C0 * ga + C1 * gb + C2 * gc) * inv;
    const dxB = (A0 * ba + A1 * bb + A2 * bc) * inv, dyB = (B0 * ba + B1 * bb + B2 * bc) * inv, cB = (C0 * ba + C1 * bb + C2 * bc) * inv;

    const td = tex.data, TW = tex.width, TH = tex.height;
    const ka = koren * alfa, ia = 1 - alfa;
    for (let y = minY; y <= maxY; y++) {
        const py = y + 0.5;
        // opseg reda: presek tri poluravni w >= 0
        let lo = minX, hi = maxX, r;
        r = B0 * py + C0;
        if (A0 > 0) { const g = Math.ceil(-r / A0 - 0.5); if (g > lo) lo = g; }
        else if (A0 < 0) { const g = Math.floor(-r / A0 - 0.5); if (g < hi) hi = g; }
        else if (r < 0) continue;
        r = B1 * py + C1;
        if (A1 > 0) { const g = Math.ceil(-r / A1 - 0.5); if (g > lo) lo = g; }
        else if (A1 < 0) { const g = Math.floor(-r / A1 - 0.5); if (g < hi) hi = g; }
        else if (r < 0) continue;
        r = B2 * py + C2;
        if (A2 > 0) { const g = Math.ceil(-r / A2 - 0.5); if (g > lo) lo = g; }
        else if (A2 < 0) { const g = Math.floor(-r / A2 - 0.5); if (g < hi) hi = g; }
        else if (r < 0) continue;
        if (lo > hi) continue;

        const px = lo + 0.5;
        let dub = cD + dxD * px + dyD * py, iz = cI + dxI * px + dyI * py;
        let uz = cU + dxU * px + dyU * py, vz = cV + dxV * px + dyV * py;
        let lr = cR + dxR * px + dyR * py, lg = cG + dxG * px + dyG * py, lb = cB + dxB * px + dyB * py;
        let zi = y * W + lo;
        for (let x = lo; x <= hi; x++, zi++, dub += dxD, iz += dxI, uz += dxU, vz += dxV, lr += dxR, lg += dxG, lb += dxB) {
            if (dub >= zBuff[zi]) continue;
            const w = 1 / iz;
            const u = uz * w, v = vz * w;
            if (mapaDlaka[(((v * razmera) | 0) & DM) * D + (((u * razmera) | 0) & DM)] < h) continue;
            let tx = (u * TW) | 0, ty = ((1 - v) * TH) | 0;
            if (tx < 0) tx = 0; else if (tx >= TW) tx = TW - 1;
            if (ty < 0) ty = 0; else if (ty >= TH) ty = TH - 1;
            const ti = (ty * TW + tx) << 2;
            const tr = lut[td[ti]], tg = lut[td[ti + 1]], tb = lut[td[ti + 2]];
            if (tr + tg + tb < 0.05) continue;
            if (matBuff[zi] === 255) {
                bojaRBuff[zi] = pozadina; bojaGBuff[zi] = pozadina; bojaBBuff[zi] = pozadina;
                matBuff[zi] = 3;
            }
            const k = ka * w;
            bojaRBuff[zi] = bojaRBuff[zi] * ia + tr * lr * k;
            bojaGBuff[zi] = bojaGBuff[zi] * ia + tg * lg * k;
            bojaBBuff[zi] = bojaBBuff[zi] * ia + tb * lb * k;
        }
    }
}

// sve ljuske jednog frejma (poziva frame)
function nacrtajKrzno(vreme) {
    if (!trKrzno) napraviMaskuKrzna();
    // LOD: dlaka kraca od nekoliko piksela ne trazi 32 ljuske
    efLjuski = brLjuski;
    if (optKrzno) {
        const duzPx = duzinaDlaka * f / Math.max(zMinKengura, NEAR) * img.width / 2;
        efLjuski = Math.max(4, Math.min(brLjuski, Math.ceil(duzPx * 1.5)));
    }
    const pozadina = gama ? dekod[16] : 16 / 255;
    const lut = gama ? dekod : lin255;
    const razmera = D * gustinaDlaka;
    for (let k = 1; k <= efLjuski; k++) {
        const h = k / efLjuski;
        temenaLjuske(h, vreme);
        if (optKrzno) {
            // providnost se preracunava da manje ljuski da istu ukupnu gustinu
            const a0 = alfaKrzno * (1 - 0.7 * h);
            const alfa = 1 - Math.pow(1 - a0, brLjuski / efLjuski);
            const koren = 0.4 + 0.6 * h;
            for (let t = 0; t < brTrouglovaKengura; t++) {
                if (trKrzno[t] === 0) continue;
                const fc = fs[t], ft = fts[t];
                fillLjuskaBrzo(fc[0], fc[1], fc[2], vts[ft[0]], vts[ft[1]], vts[ft[2]], h, koren, alfa, pozadina, lut, razmera);
            }
        } else {
            for (let t = 0; t < brTrouglovaKengura; t++) {
                fillLjuska(fs[t][0], fs[t][1], fs[t][2], vts[fts[t][0]], vts[fts[t][1]], vts[fts[t][2]], h);
            }
        }
    }
    if (peraja) nacrtajPeraja(vreme);
}

// =====================================================================================
// KORAK 22b: peraja (fins) na obrisu
// Ivica je na obrisu ako je jedan njen trougao okrenut ka kameri, a drugi nije
// (susedni trougao se nalazi preko polu-ivica: suprotna[h]). Duz takve ivice se
// podize uski cetvorougao visine jednake duzini dlake i popunjava dlakama.
// =====================================================================================
let brPeraja = 0;
const PA = [{}, {}, {}, {}];   // cetiri temena cetvorougla (sx, sy, z, u, v, hg, lr, lg, lb)
function postaviTemePeraja(o, x, y, z, u, v, hg, teme) {
    uKameru(x, y, z);
    o.z = kt.z; o.sx = kt.sx; o.sy = kt.sy; o.u = u; o.v = v; o.hg = hg;
    o.lr = svetloKrznaR[teme]; o.lg = svetloKrznaG[teme]; o.lb = svetloKrznaB[teme];
    return kt.z >= NEAR;
}
function nacrtajPeraja(vreme) {
    brPeraja = 0;
    const L = duzinaDlaka * 1.4;
    const spust = gravOn ? 0.5 * L : 0;
    const vet = vetarOn ? 0.3 * L : 0;
    for (let h = 0; h < 3 * brTrouglovaKengura; h++) {
        const s = suprotna[h];
        if (s < h) continue;                       // svaka ivica jednom (i preskace granicne, s = -1)
        const t1 = (h / 3) | 0, t2 = (s / 3) | 0;
        if (liceT[t1] === liceT[t2]) continue;     // nije ivica obrisa
        if (trKrzno[t1] === 0 && trKrzno[t2] === 0) continue;
        const k = h % 3;
        const a = polazno[h], b = polazno[h - k + (k + 1) % 3];
        const tv = liceT[t1] ? t1 : t2;            // UV uzimamo sa trougla koji se vidi
        const kk = tv === t1 ? k : -1;
        let uvA, uvB;
        if (kk >= 0) { uvA = vts[fts[t1][k]]; uvB = vts[fts[t1][(k + 1) % 3]]; }
        else {
            const ks = s % 3;   // u suprotnoj polu-ivici temena idu obrnuto (b -> a)
            uvB = vts[fts[t2][ks]]; uvA = vts[fts[t2][(ks + 1) % 3]];
        }
        const na = trouglovi.normaleTemena[a], nb = trouglovi.normaleTemena[b];
        const A = vs[a], B = vs[b];
        const wa = vet * Math.sin(vreme * 2 + a * 0.37), wb = vet * Math.sin(vreme * 2 + b * 0.37);
        if (!postaviTemePeraja(PA[0], A.x, A.y, A.z, uvA.u, uvA.v, 0, a)) continue;
        if (!postaviTemePeraja(PA[1], B.x, B.y, B.z, uvB.u, uvB.v, 0, b)) continue;
        if (!postaviTemePeraja(PA[2], B.x + nb.x * L + wb, B.y + nb.y * L - spust, B.z + nb.z * L, uvB.u, uvB.v, 1, b)) continue;
        if (!postaviTemePeraja(PA[3], A.x + na.x * L + wa, A.y + na.y * L - spust, A.z + na.z * L, uvA.u, uvA.v, 1, a)) continue;
        rasterPeraja(PA[0], PA[1], PA[2]);
        rasterPeraja(PA[0], PA[2], PA[3]);
        brPeraja++;
    }
}
function rasterPeraja(a, b, c) {
    const W = img.width;
    const minX = Math.max(0, Math.floor(Math.min(a.sx, b.sx, c.sx))), maxX = Math.min(W - 1, Math.ceil(Math.max(a.sx, b.sx, c.sx)));
    const minY = Math.max(0, Math.floor(Math.min(a.sy, b.sy, c.sy))), maxY = Math.min(img.height - 1, Math.ceil(Math.max(a.sy, b.sy, c.sy)));
    const povrs = (b.sx - a.sx) * (c.sy - a.sy) - (b.sy - a.sy) * (c.sx - a.sx);
    if (povrs === 0 || minX > maxX || minY > maxY) return;
    const iza = 1 / a.z, izb = 1 / b.z, izc = 1 / c.z;
    const lut = gama ? dekod : lin255, td = tex.data, TW = tex.width, TH = tex.height;
    const pozadina = gama ? dekod[16] : 16 / 255;
    const razmera = D * gustinaDlaka;
    for (let y = minY; y <= maxY; y++) {
        const py = y + 0.5;
        for (let x = minX; x <= maxX; x++) {
            const px = x + 0.5;
            const w0 = ((c.sx - b.sx) * (py - b.sy) - (c.sy - b.sy) * (px - b.sx)) / povrs;
            const w1 = ((a.sx - c.sx) * (py - c.sy) - (a.sy - c.sy) * (px - c.sx)) / povrs;
            const w2 = 1 - w0 - w1;
            if (w0 < 0 || w1 < 0 || w2 < 0) continue;
            const zi = y * W + x;
            const dub = w0 * a.z + w1 * b.z + w2 * c.z;
            if (dub >= zBuff[zi]) continue;
            const iz = w0 * iza + w1 * izb + w2 * izc, q = 1 / iz;
            const u = (w0 * a.u * iza + w1 * b.u * izb + w2 * c.u * izc) * q;
            const v = (w0 * a.v * iza + w1 * b.v * izb + w2 * c.v * izc) * q;
            const hg = (w0 * a.hg * iza + w1 * b.hg * izb + w2 * c.hg * izc) * q;
            if (mapaDlaka[(((v * razmera) | 0) & DM) * D + (((u * razmera) | 0) & DM)] < hg) continue;
            let tx = (u * TW) | 0, ty = ((1 - v) * TH) | 0;
            tx = tx < 0 ? 0 : tx >= TW ? TW - 1 : tx; ty = ty < 0 ? 0 : ty >= TH ? TH - 1 : ty;
            const ti = (ty * TW + tx) << 2;
            const tr = lut[td[ti]], tg = lut[td[ti + 1]], tb = lut[td[ti + 2]];
            if (tr + tg + tb < 0.05) continue;
            const lr = (w0 * a.lr * iza + w1 * b.lr * izb + w2 * c.lr * izc) * q;
            const lg = (w0 * a.lg * iza + w1 * b.lg * izb + w2 * c.lg * izc) * q;
            const lb = (w0 * a.lb * iza + w1 * b.lb * izb + w2 * c.lb * izc) * q;
            if (matBuff[zi] === 255) {
                bojaRBuff[zi] = pozadina; bojaGBuff[zi] = pozadina; bojaBBuff[zi] = pozadina; matBuff[zi] = 3;
            }
            const alfa = 0.8 * alfaKrzno * (1 - 0.7 * hg), sen = 0.4 + 0.6 * hg;
            bojaRBuff[zi] = bojaRBuff[zi] * (1 - alfa) + tr * lr * sen * alfa;
            bojaGBuff[zi] = bojaGBuff[zi] * (1 - alfa) + tg * lg * sen * alfa;
            bojaBBuff[zi] = bojaBBuff[zi] * (1 - alfa) + tb * lb * sen * alfa;
        }
    }
}

// =====================================================================================
// KORAK 23: pojedinacne dlake kao kubne Bezjeove krive (knjiga, 12.2.2 i 12.4)
//   gamma(t) = (1-t)^3 P0 + 3t(1-t)^2 P1 + 3t^2(1-t) P2 + t^3 P3
// Tri nacina racunanja tacaka krive (taster 3):
//   0 = iterativno, polinom u Hornerovoj shemi (tri mnozenja po koordinati),
//   1 = de Kasteljau za svako t (sest linearnih interpolacija po koordinati),
//   2 = rekurzivna podela de Kasteljau sve dok segment nije dovoljno prav.
// =====================================================================================
let pramenovi = false;        // taster G
let metodKrive = 0;           // taster 3
let segPramena = 8;           // broj segmenata za metode 0 i 1
const IZBOR_PRAMENOVA = [1000, 3000, 6000];
let izborPramenova = 1;       // taster 1
const MAXP = 6000;
const prX = new Float32Array(MAXP), prY = new Float32Array(MAXP), prZ = new Float32Array(MAXP);
const prNX = new Float32Array(MAXP), prNY = new Float32Array(MAXP), prNZ = new Float32Array(MAXP);
const prTX = new Float32Array(MAXP), prTY = new Float32Array(MAXP), prTZ = new Float32Array(MAXP);
const prR = new Float32Array(MAXP), prG = new Float32Array(MAXP), prB = new Float32Array(MAXP);
const prDuz = new Float32Array(MAXP), prFaza = new Float32Array(MAXP);
const prTeme = new Int32Array(MAXP);
let brKorena = 0;
let segmenataUFrejmu = 0;
let merenjeKrivih = null;

// pseudo-slucajni brojevi sa semenom (iste dlake pri svakom pokretanju)
function napraviRng(seme) {
    let a = seme >>> 0;
    return function () {
        a = (a + 0x6D2B79F5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function napraviPramenove() {
    if (!trKrzno) napraviMaskuKrzna();
    const rnd = napraviRng(12345);
    // kumulativna povrsina: verovatnoca izbora trougla srazmerna je njegovoj povrsini
    const kum = new Float64Array(brTrouglovaKengura);
    let ukupno = 0;
    for (let t = 0; t < brTrouglovaKengura; t++) {
        if (trKrzno[t]) {
            const A = vs[fs[t][0]], B = vs[fs[t][1]], C = vs[fs[t][2]];
            const e1x = B.x - A.x, e1y = B.y - A.y, e1z = B.z - A.z, e2x = C.x - A.x, e2y = C.y - A.y, e2z = C.z - A.z;
            const cx = e1y * e2z - e1z * e2y, cy = e1z * e2x - e1x * e2z, cz = e1x * e2y - e1y * e2x;
            ukupno += 0.5 * Math.sqrt(cx * cx + cy * cy + cz * cz);
        }
        kum[t] = ukupno;
    }
    let n = 0, pokusaji = 0;
    while (n < MAXP && pokusaji < MAXP * 20) {
        pokusaji++;
        const r = rnd() * ukupno;
        let lo = 0, hi = brTrouglovaKengura - 1;
        while (lo < hi) { const m = (lo + hi) >> 1; if (kum[m] < r) lo = m + 1; else hi = m; }
        const t = lo;
        // ravnomerna tacka u trouglu: (1 - sqrt(r1), sqrt(r1)(1 - r2), sqrt(r1) r2)
        const r1 = Math.sqrt(rnd()), r2 = rnd();
        const wa = 1 - r1, wb = r1 * (1 - r2), wc = r1 * r2;
        const ia = fs[t][0], ib = fs[t][1], ic = fs[t][2];
        const ua = vts[fts[t][0]], ub = vts[fts[t][1]], uc = vts[fts[t][2]];
        const u = wa * ua.u + wb * ub.u + wc * uc.u, v = wa * ua.v + wb * ub.v + wc * uc.v;
        let x = Math.floor(u * tex.width), y = Math.floor((1 - v) * tex.height);
        x = Math.max(0, Math.min(tex.width - 1, x)); y = Math.max(0, Math.min(tex.height - 1, y));
        const ti = (y * tex.width + x) * 4;
        const cr = dekod[tex.data[ti]], cg = dekod[tex.data[ti + 1]], cb = dekod[tex.data[ti + 2]];
        if (cr + cg + cb < 0.08) continue;
        const na = trouglovi.normaleTemena[ia], nb = trouglovi.normaleTemena[ib], nc = trouglovi.normaleTemena[ic];
        let nx = wa * na.x + wb * nb.x + wc * nc.x, ny = wa * na.y + wb * nb.y + wc * nc.y, nz = wa * na.z + wb * nb.z + wc * nc.z;
        const dn = Math.hypot(nx, ny, nz) || 1; nx /= dn; ny /= dn; nz /= dn;
        let tx = tanTrX[t], ty = tanTrY[t], tz = tanTrZ[t];
        const sk = tx * nx + ty * ny + tz * nz; tx -= sk * nx; ty -= sk * ny; tz -= sk * nz;
        const dt = Math.hypot(tx, ty, tz);
        if (dt < 1e-6) { tx = 0; ty = -1; tz = 0; } else { tx /= dt; ty /= dt; tz /= dt; }
        const A = vs[ia], B = vs[ib], C = vs[ic];
        prX[n] = wa * A.x + wb * B.x + wc * C.x; prY[n] = wa * A.y + wb * B.y + wc * C.y; prZ[n] = wa * A.z + wb * B.z + wc * C.z;
        prNX[n] = nx; prNY[n] = ny; prNZ[n] = nz; prTX[n] = tx; prTY[n] = ty; prTZ[n] = tz;
        prR[n] = cr; prG[n] = cg; prB[n] = cb;
        prDuz[n] = 0.6 + 0.8 * rnd(); prFaza[n] = rnd() * 6.283;
        prTeme[n] = wa >= wb && wa >= wc ? ia : (wb >= wc ? ib : ic);
        n++;
    }
    brKorena = n;
}

// kontrolne tacke pramena i (P0..P3 u nizu kp, 12 brojeva)
const kp = new Float64Array(12);
function kontrolnePramena(i, vreme) {
    const L = duzinaDlaka * 2.6 * prDuz[i];
    const g = gravOn ? 0.9 : 0.35;
    const wv = vetarOn ? 0.7 * Math.sin(vreme * 2.3 + prFaza[i]) : 0;
    const nx = prNX[i], ny = prNY[i], nz = prNZ[i], tx = prTX[i], ty = prTY[i], tz = prTZ[i];
    kp[0] = prX[i]; kp[1] = prY[i]; kp[2] = prZ[i];
    kp[3] = kp[0] + nx * L / 3; kp[4] = kp[1] + ny * L / 3; kp[5] = kp[2] + nz * L / 3;
    let dx = nx * 0.45 + tx * 0.8 + wv, dy = ny * 0.45 + ty * 0.8 - g, dz = nz * 0.45 + tz * 0.8;
    let d = Math.hypot(dx, dy, dz) || 1;
    kp[6] = kp[3] + dx / d * L / 3; kp[7] = kp[4] + dy / d * L / 3; kp[8] = kp[5] + dz / d * L / 3;
    dx = nx * 0.1 + tx * 0.9 + 1.6 * wv; dy = ny * 0.1 + ty * 0.9 - 1.6 * g; dz = nz * 0.1 + tz * 0.9;
    d = Math.hypot(dx, dy, dz) || 1;
    kp[9] = kp[6] + dx / d * L / 3; kp[10] = kp[7] + dy / d * L / 3; kp[11] = kp[8] + dz / d * L / 3;
    return L;
}

// tacke krive se upisuju u tackeKrive (x, y, z, t), vraca se broj tacaka
const MAXT = 130;
const tackeKrive = new Float64Array(4 * MAXT);
function krivaHorner(n) {
    // gamma(t) = c0 + c1 t + c2 t^2 + c3 t^3 (Bezjeova matrica primenjena na kontrolne tacke)
    for (let k = 0; k < 3; k++) {
        const p0 = kp[k], p1 = kp[3 + k], p2 = kp[6 + k], p3 = kp[9 + k];
        const c1 = 3 * (p1 - p0), c2 = 3 * (p0 - 2 * p1 + p2), c3 = -p0 + 3 * p1 - 3 * p2 + p3;
        for (let j = 0; j <= n; j++) {
            const t = j / n;
            tackeKrive[4 * j + k] = ((c3 * t + c2) * t + c1) * t + p0;   // Horner: tri mnozenja
        }
    }
    for (let j = 0; j <= n; j++) tackeKrive[4 * j + 3] = j / n;
    return n + 1;
}
function krivaDeKasteljau(n) {
    for (let j = 0; j <= n; j++) {
        const t = j / n, s = 1 - t;
        for (let k = 0; k < 3; k++) {
            const a = s * kp[k] + t * kp[3 + k], b = s * kp[3 + k] + t * kp[6 + k], c = s * kp[6 + k] + t * kp[9 + k];
            const d = s * a + t * b, e = s * b + t * c;
            tackeKrive[4 * j + k] = s * d + t * e;
        }
        tackeKrive[4 * j + 3] = t;
    }
    return n + 1;
}
// rekurzivna podela: kriva se deli na pola (de Kasteljau) dok kontrolni poligon nije skoro prava linija
let brTacakaPodele = 0;
let tolerancijaPodele = 0;
const stekPodele = new Float64Array(14 * 40);
function krivaPodela(L) {
    tolerancijaPodele = 0.004 * L;
    brTacakaPodele = 0;
    tackeKrive[0] = kp[0]; tackeKrive[1] = kp[1]; tackeKrive[2] = kp[2]; tackeKrive[3] = 0;
    brTacakaPodele = 1;
    podeli(kp[0], kp[1], kp[2], kp[3], kp[4], kp[5], kp[6], kp[7], kp[8], kp[9], kp[10], kp[11], 0, 1, 0);
    return brTacakaPodele;
}
function podeli(x0, y0, z0, x1, y1, z1, x2, y2, z2, x3, y3, z3, t0, t1, dubina) {
    // test ravnosti: rastojanje unutrasnjih kontrolnih tacaka od duzi P0-P3
    const dx = x3 - x0, dy = y3 - y0, dz = z3 - z0;
    const dd = dx * dx + dy * dy + dz * dz || 1e-12;
    const r1 = rastojanjeOdPrave(x1 - x0, y1 - y0, z1 - z0, dx, dy, dz, dd);
    const r2 = rastojanjeOdPrave(x2 - x0, y2 - y0, z2 - z0, dx, dy, dz, dd);
    if (dubina >= 6 || (r1 < tolerancijaPodele && r2 < tolerancijaPodele) || brTacakaPodele >= MAXT - 1) {
        const j = brTacakaPodele++;
        tackeKrive[4 * j] = x3; tackeKrive[4 * j + 1] = y3; tackeKrive[4 * j + 2] = z3; tackeKrive[4 * j + 3] = t1;
        return;
    }
    // de Kasteljau za t = 1/2: leva polovina (x0, a, d, g), desna (g, e, c, x3)
    const ax = (x0 + x1) / 2, ay = (y0 + y1) / 2, az = (z0 + z1) / 2;
    const bx = (x1 + x2) / 2, by = (y1 + y2) / 2, bz = (z1 + z2) / 2;
    const cx = (x2 + x3) / 2, cy = (y2 + y3) / 2, cz = (z2 + z3) / 2;
    const ddx = (ax + bx) / 2, ddy = (ay + by) / 2, ddz = (az + bz) / 2;
    const ex = (bx + cx) / 2, ey = (by + cy) / 2, ez = (bz + cz) / 2;
    const gx = (ddx + ex) / 2, gy = (ddy + ey) / 2, gz = (ddz + ez) / 2;
    const tm = (t0 + t1) / 2;
    podeli(x0, y0, z0, ax, ay, az, ddx, ddy, ddz, gx, gy, gz, t0, tm, dubina + 1);
    podeli(gx, gy, gz, ex, ey, ez, cx, cy, cz, x3, y3, z3, tm, t1, dubina + 1);
}
function rastojanjeOdPrave(px, py, pz, dx, dy, dz, dd) {
    const s = (px * dx + py * dy + pz * dz) / dd;
    const qx = px - s * dx, qy = py - s * dy, qz = pz - s * dz;
    return Math.sqrt(qx * qx + qy * qy + qz * qz);
}
function tackePramena(i, vreme) {
    const L = kontrolnePramena(i, vreme);
    if (metodKrive === 0) return krivaHorner(segPramena);
    if (metodKrive === 1) return krivaDeKasteljau(segPramena);
    return krivaPodela(L);
}

// linija dlake u linearni bafer boja (dubinski test bez upisa, alfa opada ka vrhu)
function linijaDlake(x0, y0, z0, x1, y1, z1, r, g, b, a0, a1) {
    const dx = x1 - x0, dy = y1 - y0;
    const koraka = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
    const W = img.width, H = img.height;
    const pozadina = gama ? dekod[16] : 16 / 255;
    for (let k = 0; k <= koraka; k++) {
        const s = k / koraka;
        const x = (x0 + dx * s) | 0, y = (y0 + dy * s) | 0;
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const zi = y * W + x;
        const z = z0 + (z1 - z0) * s;
        if (z >= zBuff[zi]) continue;
        if (matBuff[zi] === 255) { bojaRBuff[zi] = pozadina; bojaGBuff[zi] = pozadina; bojaBBuff[zi] = pozadina; matBuff[zi] = 3; }
        const a = a0 + (a1 - a0) * s;
        bojaRBuff[zi] = bojaRBuff[zi] * (1 - a) + r * a;
        bojaGBuff[zi] = bojaGBuff[zi] * (1 - a) + g * a;
        bojaBBuff[zi] = bojaBBuff[zi] * (1 - a) + b * a;
    }
}

function nacrtajPramenove(vreme) {
    if (brKorena === 0) napraviPramenove();
    const n = Math.min(brKorena, IZBOR_PRAMENOVA[izborPramenova]);
    segmenataUFrejmu = 0;
    for (let i = 0; i < n; i++) {
        const br = tackePramena(i, vreme);
        const te = prTeme[i];
        const lr = svetloKrznaR[te], lg = svetloKrznaG[te], lb = svetloKrznaB[te];
        uKameru(tackeKrive[0], tackeKrive[1], tackeKrive[2]);
        let px = kt.sx, py = kt.sy, pz = kt.z, pt = 0, ok = kt.z >= NEAR;
        for (let j = 1; j < br; j++) {
            uKameru(tackeKrive[4 * j], tackeKrive[4 * j + 1], tackeKrive[4 * j + 2]);
            const t = tackeKrive[4 * j + 3];
            const ok2 = kt.z >= NEAR;
            if (ok && ok2) {
                const sv = 0.55 + 0.45 * t;
                linijaDlake(px, py, pz, kt.sx, kt.sy, kt.z,
                    prR[i] * lr * sv, prG[i] * lg * sv, prB[i] * lb * sv, 0.75 * (1 - 0.7 * pt), 0.75 * (1 - 0.7 * t));
                segmenataUFrejmu++;
            }
            px = kt.sx; py = kt.sy; pz = kt.z; pt = t; ok = ok2;
        }
    }
}

// poredjenje tri nacina racunanja tacaka (taster N ispisuje rezultat u konzolu)
// meri se samo racunanje tacaka krive (kontrolne tacke se izracunaju unapred)
function greskaPoligona(br) {   // najvece rastojanje krive od izlomljene linije (64 uzorka po krivoj)
    let max = 0;
    for (let k = 0; k <= 64; k++) {
        const t = k / 64, q = 1 - t;
        const b0 = q * q * q, b1 = 3 * t * q * q, b2 = 3 * t * t * q, b3 = t * t * t;
        const x = b0 * kp[0] + b1 * kp[3] + b2 * kp[6] + b3 * kp[9];
        const y = b0 * kp[1] + b1 * kp[4] + b2 * kp[7] + b3 * kp[10];
        const z = b0 * kp[2] + b1 * kp[5] + b2 * kp[8] + b3 * kp[11];
        let j = 1;
        while (j < br - 1 && tackeKrive[4 * j + 3] < t) j++;
        const ax = tackeKrive[4 * (j - 1)], ay = tackeKrive[4 * (j - 1) + 1], az = tackeKrive[4 * (j - 1) + 2];
        const dx = tackeKrive[4 * j] - ax, dy = tackeKrive[4 * j + 1] - ay, dz = tackeKrive[4 * j + 2] - az;
        const dd = dx * dx + dy * dy + dz * dz || 1e-12;
        let s = ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / dd; s = Math.max(0, Math.min(1, s));
        max = Math.max(max, Math.hypot(x - ax - s * dx, y - ay - s * dy, z - az - s * dz));
    }
    return max;
}
function uporediKrive() {
    if (brKorena === 0) napraviPramenove();
    const n = Math.min(brKorena, IZBOR_PRAMENOVA[izborPramenova]);
    const ponavljanja = 50, rez = {};
    const stari = metodKrive;
    const sveKP = new Float64Array(12 * n), duz = new Float64Array(n);
    for (let i = 0; i < n; i++) { duz[i] = kontrolnePramena(i, 0); sveKP.set(kp, 12 * i); }
    // tacnost: Horner prema de Kasteljau (iste vrednosti t)
    let maxRazlika = 0;
    const kopija = new Float64Array(4 * MAXT);
    for (let i = 0; i < n; i++) {
        kp.set(sveKP.subarray(12 * i, 12 * i + 12));
        krivaHorner(segPramena); kopija.set(tackeKrive);
        krivaDeKasteljau(segPramena);
        for (let j = 0; j <= segPramena; j++) for (let k = 0; k < 3; k++)
            maxRazlika = Math.max(maxRazlika, Math.abs(kopija[4 * j + k] - tackeKrive[4 * j + k]));
    }
    let srDuz = 0; for (let i = 0; i < n; i++) srDuz += duz[i]; srDuz /= n;
    for (const [ime, m] of [["horner", 0], ["deKasteljau", 1], ["podela", 2]]) {
        let tacaka = 0, greska = 0;
        const t0 = performance.now();
        for (let p = 0; p < ponavljanja; p++) {
            for (let i = 0; i < n; i++) {
                kp.set(sveKP.subarray(12 * i, 12 * i + 12));
                tacaka += m === 0 ? krivaHorner(segPramena) : (m === 1 ? krivaDeKasteljau(segPramena) : krivaPodela(duz[i]));
            }
        }
        const ms = (performance.now() - t0) / ponavljanja;
        for (let i = 0; i < n; i++) {   // greska aproksimacije, relativno u odnosu na duzinu pramena
            kp.set(sveKP.subarray(12 * i, 12 * i + 12));
            const br = m === 0 ? krivaHorner(segPramena) : (m === 1 ? krivaDeKasteljau(segPramena) : krivaPodela(duz[i]));
            greska = Math.max(greska, greskaPoligona(br) / duz[i]);
        }
        rez[ime] = { ms: +ms.toFixed(3), tacakaPoKrivoj: +(tacaka / ponavljanja / n).toFixed(2),
                     nsPoTacki: +(ms * 1e6 / (tacaka / ponavljanja)).toFixed(1), relGreska: +greska.toExponential(2) };
    }
    metodKrive = stari;
    rez.pramenova = n; rez.segmenata = segPramena; rez.maxRazlikaHornerDeKasteljau = maxRazlika; rez.srednjaDuzina = srDuz;
    merenjeKrivih = rez;
    console.log("Krive:", JSON.stringify(rez));
    return rez;
}

// =====================================================================================
// KORAK 24: kamera po splajnu (knjiga, 12.3.1 i 12.3.2)
// Zatvorena kriva kroz 8 kontrolnih tacaka oko kengura.
//   Katmul-Rom: prolazi kroz tacke, tangenta u Pi je tau (P(i+1) - P(i-1)), klasa C1.
//   Uniformni kubni B-splajn: ne prolazi kroz tacke, ali je klase C2.
// =====================================================================================
function segmentSplajna(t, P) {   // u P upisuje 4 kontrolne tacke segmenta, vraca lokalno s
    const n = kontrolneTacke.length;
    const seg = Math.floor(t);
    const i = ((seg % n) + n) % n;
    P[0] = kontrolneTacke[(i - 1 + n) % n]; P[1] = kontrolneTacke[i];
    P[2] = kontrolneTacke[(i + 1) % n]; P[3] = kontrolneTacke[(i + 2) % n];
    return t - seg;
}
const Pseg = [null, null, null, null];
function koefSplajna(k, P, c) {   // koeficijenti c0..c3 za koordinatu k ("x", "y" ili "z")
    const p0 = P[0][k], p1 = P[1][k], p2 = P[2][k], p3 = P[3][k];
    if (tipSplajna === 0) {
        c[0] = p1;
        c[1] = tau * (p2 - p0);
        c[2] = 2 * tau * p0 + (tau - 3) * p1 + (3 - 2 * tau) * p2 - tau * p3;
        c[3] = -tau * p0 + (2 - tau) * p1 + (tau - 2) * p2 + tau * p3;
    } else {   // B-splajn u istom obliku (1/6 [1 4 1 0; -3 0 3 0; 3 -6 3 0; -1 3 -3 1])
        c[0] = (p0 + 4 * p1 + p2) / 6;
        c[1] = (-3 * p0 + 3 * p2) / 6;
        c[2] = (3 * p0 - 6 * p1 + 3 * p2) / 6;
        c[3] = (-p0 + 3 * p1 - 3 * p2 + p3) / 6;
    }
}
const ckoef = new Float64Array(4);
function tackaSplajna(t) {
    const s = segmentSplajna(t, Pseg);
    for (const k of ["x", "y", "z"]) {
        koefSplajna(k, Pseg, ckoef);
        tackaS[k] = ((ckoef[3] * s + ckoef[2]) * s + ckoef[1]) * s + ckoef[0];   // Horner
    }
    return tackaS;
}
const izvod2 = { x: 0, y: 0, z: 0 };
function drugiIzvodSplajna(t) {   // gamma''(s) = 2 c2 + 6 c3 s
    const s = segmentSplajna(t, Pseg);
    for (const k of ["x", "y", "z"]) {
        koefSplajna(k, Pseg, ckoef);
        izvod2[k] = 2 * ckoef[2] + 6 * ckoef[3] * s;
    }
    return izvod2;
}
// najveci skok drugog izvoda u spojevima segmenata
function skokDrugogIzvoda() {
    const n = kontrolneTacke.length;
    let max = 0;
    for (let i = 0; i < n; i++) {
        const levo = drugiIzvodSplajna(i - 1e-9);   // kraj segmenta i-1
        const lx = levo.x, ly = levo.y, lz = levo.z;
        const desno = drugiIzvodSplajna(i);           // pocetak segmenta i
        max = Math.max(max, Math.hypot(desno.x - lx, desno.y - ly, desno.z - lz));
    }
    return max;
}
function skokoviSvihSplajnova() {
    const st = tipSplajna, sTau = tau, rez = {};
    tipSplajna = 0;
    for (const tv of [0, 0.5, 1]) { tau = tv; rez["katmulRom_tau" + tv] = +skokDrugogIzvoda().toFixed(4); }
    tipSplajna = 1; tau = 0.5; rez.bSplajn = +skokDrugogIzvoda().toFixed(6);
    tipSplajna = st; tau = sTau;
    rez.velicina = velicina;
    console.log("Skokovi drugog izvoda:", JSON.stringify(rez));
    return rez;
}
// tabela duzine luka za kretanje konstantnom brzinom (C drugi put)
const LUK_N = 1600;
const duzineLuka = new Float64Array(LUK_N + 1);
let kljucLuka = "", ukupnaDuzina = 1, splajnS = 0;
function pripremiLuk() {
    const kljuc = tipSplajna + "|" + tau;
    if (kljuc === kljucLuka) return;
    kljucLuka = kljuc;
    const n = kontrolneTacke.length;
    tackaSplajna(0);
    let px = tackaS.x, py = tackaS.y, pz = tackaS.z, s = 0;
    duzineLuka[0] = 0;
    for (let i = 1; i <= LUK_N; i++) {
        tackaSplajna(i * n / LUK_N);
        s += Math.hypot(tackaS.x - px, tackaS.y - py, tackaS.z - pz);
        duzineLuka[i] = s;
        px = tackaS.x; py = tackaS.y; pz = tackaS.z;
    }
    ukupnaDuzina = s;
}
function tZaDuzinu(d) {   // binarna pretraga u tabeli, pa linearna interpolacija
    d = ((d % ukupnaDuzina) + ukupnaDuzina) % ukupnaDuzina;
    let lo = 0, hi = LUK_N;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (duzineLuka[m] < d) lo = m; else hi = m; }
    const deo = (d - duzineLuka[lo]) / Math.max(1e-12, duzineLuka[hi] - duzineLuka[lo]);
    return (lo + deo) * kontrolneTacke.length / LUK_N;
}
function pomeriKameruPoSplajnu(dt) {
    let t;
    if (kameraSplajn === 1) { splajnT += brzinaSplajna * dt; t = splajnT; }
    else {
        pripremiLuk();
        splajnS += brzinaSplajna * dt * ukupnaDuzina / kontrolneTacke.length;
        t = tZaDuzinu(splajnS);
    }
    tackaSplajna(t);
    cam.x = tackaS.x; cam.y = tackaS.y; cam.z = tackaS.z;
    const dx = cX - cam.x, dy = cY - cam.y, dz = cZ - cam.z;
    cam.yaw = Math.atan2(dx, dz);
    cam.pitch = Math.atan2(-dy, Math.hypot(dx, dz));
}
function nacrtajSplajn() {
    const n = kontrolneTacke.length;
    // kontrolni poligon (sivo)
    for (let i = 0; i < n; i++) {
        const a = wTc(kontrolneTacke[i]), b = wTc(kontrolneTacke[(i + 1) % n]);
        if (a.z < NEAR || b.z < NEAR) continue;
        const sa = screen(project(a)), sb = screen(project(b));
        linijaZ(sa.x, sa.y, a.z, sb.x, sb.y, b.z, 120, 120, 130);
    }
    // kriva: zuto za Katmul-Rom, cijan za B-splajn
    const cr = tipSplajna === 0 ? 255 : 60, cg = tipSplajna === 0 ? 210 : 220, cb = tipSplajna === 0 ? 40 : 255;
    let prethodna = null;
    for (let i = 0; i <= 240; i++) {
        tackaSplajna(i * n / 240);
        const p = wTc(tackaS);
        if (prethodna && p.z >= NEAR && prethodna.z >= NEAR) {
            const sa = screen(project(prethodna)), sb = screen(project(p));
            linijaZ(sa.x, sa.y, prethodna.z, sb.x, sb.y, p.z, cr, cg, cb);
        }
        prethodna = p;
    }
    // kontrolne tacke (crveno)
    for (const P of kontrolneTacke) {
        const c = wTc(P);
        if (c.z < NEAR) continue;
        const s = screen(project(c));
        for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) {
            const x = Math.round(s.x) + dx, y = Math.round(s.y) + dy;
            if (x < 0 || y < 0 || x >= img.width || y >= img.height) continue;
            if (c.z <= zBuff[y * img.width + x] * 1.01) setPixel(x, y, 255, 60, 60);
        }
    }
}

// =====================================================================================
// KORAK 25: teren kao bikubna Bezjeova povrs (knjiga, 12.5)
//   gamma(s, t) = G(t) . M . S(s)   =>   h(s, t) = sum_k sum_l B_k(t) B_l(s) H_kl
// Kontrolna mreza 10 x 10 = 3 x 3 zakrpe koje dele ivice. Unutrasnje tacke su
// na visini poda (kengur stoji na ravnom), brda su po obodu. Tacke na granicama
// zakrpa su srednje vrednosti suseda, pa je spoj zakrpa klase C1.
// =====================================================================================
let rezimTerena = 0;   // taster M: 0 ravan pod, 1 teren, 2 teren + kontrolna mreza
const TER_N = 10;
const terH = new Float64Array(TER_N * TER_N);
let visinaBrda = 0.45 * velicina;
const visinaTexela = new Float32Array(N * N);   // visina terena u centru svakog teksela senki
function napraviKontrolnuMrezu() {
    for (let i = 0; i < TER_N; i++) {
        for (let j = 0; j < TER_N; j++) {
            const d = Math.max(Math.abs(i - 4.5), Math.abs(j - 4.5));
            terH[i * TER_N + j] = d <= 2.5 ? 0 : visinaBrda * (d - 2.5) / 2 * (0.7 + 0.3 * Math.sin(1.7 * i + 0.9 * j));
        }
    }
    for (const b of [3, 6]) for (let j = 0; j < TER_N; j++)
        terH[b * TER_N + j] = (terH[(b - 1) * TER_N + j] + terH[(b + 1) * TER_N + j]) / 2;
    for (const b of [3, 6]) for (let i = 0; i < TER_N; i++)
        terH[i * TER_N + b] = (terH[i * TER_N + b - 1] + terH[i * TER_N + b + 1]) / 2;
}
const bern = new Float64Array(4), bernD = new Float64Array(4), bern2 = new Float64Array(4), bern2D = new Float64Array(4);
function bernstajn(s, B, dB) {
    const q = 1 - s;
    B[0] = q * q * q; B[1] = 3 * s * q * q; B[2] = 3 * s * s * q; B[3] = s * s * s;
    dB[0] = -3 * q * q; dB[1] = 3 * q * q - 6 * s * q; dB[2] = 6 * s * q - 3 * s * s; dB[3] = 3 * s * s;
}
const ter = { h: 0, hs: 0, ht: 0 };
function visinaTerena(s, t) {   // s, t iz [0, 1] za ceo pod; racuna i parcijalne izvode
    const ps = Math.min(2, Math.floor(s * 3)), pt = Math.min(2, Math.floor(t * 3));
    bernstajn(s * 3 - ps, bern, bernD);
    bernstajn(t * 3 - pt, bern2, bern2D);
    let h = 0, hs = 0, ht = 0;
    for (let k = 0; k < 4; k++) {
        for (let l = 0; l < 4; l++) {
            const H = terH[(3 * pt + k) * TER_N + 3 * ps + l];
            h += bern2[k] * bern[l] * H;
            hs += bern2[k] * bernD[l] * H * 3;   // lanac: ls = 3s
            ht += bern2D[k] * bern[l] * H * 3;
        }
    }
    ter.h = h; ter.hs = hs; ter.ht = ht;
    return h;
}
function primeniTeren() {
    napraviKontrolnuMrezu();
    const P = 2 * podPola;
    for (let j = 0; j <= POD_N; j++) {
        for (let i = 0; i <= POD_N; i++) {
            const v = brTemenaKengura + j * (POD_N + 1) + i;
            if (rezimTerena > 0) {
                visinaTerena(i / POD_N, j / POD_N);
                vs[v].y = yPod + ter.h;
                // normala = dgamma/dt x dgamma/ds = (-P hs, P^2, -P ht), normalizovano
                const nx = -ter.hs / P, nz = -ter.ht / P, d = Math.hypot(nx, 1, nz);
                trouglovi.normaleTemena[v] = { x: nx / d, y: 1 / d, z: nz / d };
            } else {
                vs[v].y = yPod;
                trouglovi.normaleTemena[v] = { x: 0, y: 1, z: 0 };
            }
        }
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++)
        visinaTexela[j * N + i] = rezimTerena > 0 ? visinaTerena((i + 0.5) / N, (j + 0.5) / N) : 0;
    kesPotpis = "";
}
function nacrtajKontrolnuMrezu() {
    const tacka = (i, j) => wTc({ x: cX - podPola + 2 * podPola * j / (TER_N - 1), y: yPod + terH[i * TER_N + j], z: cZ - podPola + 2 * podPola * i / (TER_N - 1) });
    for (let i = 0; i < TER_N; i++) {
        for (let j = 0; j < TER_N; j++) {
            const a = tacka(i, j);
            if (a.z < NEAR) continue;
            const sa = screen(project(a));
            for (const [di, dj] of [[0, 1], [1, 0]]) {
                if (i + di >= TER_N || j + dj >= TER_N) continue;
                const b = tacka(i + di, j + dj);
                if (b.z < NEAR) continue;
                const sb = screen(project(b));
                const granica = (di === 0 && i % 3 === 0) || (dj === 0 && j % 3 === 0);
                linijaZ(sa.x, sa.y, 0.001, sb.x, sb.y, 0.001, granica ? 255 : 90, granica ? 140 : 200, granica ? 60 : 255);
            }
            for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) setPixel(Math.round(sa.x) + dx, Math.round(sa.y) + dy, 255, 255, 255);
        }
    }
}

// =====================================================================================
// TASTERI za nove opcije
// =====================================================================================
window.addEventListener("keydown", e => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === "o") { optKrzno = !optKrzno; kesPotpis = ""; }
    if (k === "u") { peraja = !peraja; }
    if (k === "g") { pramenovi = !pramenovi; }
    if (k === "3") { metodKrive = (metodKrive + 1) % 3; }
    if (k === "1") { izborPramenova = (izborPramenova + 1) % IZBOR_PRAMENOVA.length; }
    if (k === "c") { kameraSplajn = (kameraSplajn + 1) % 3; }
    if (k === "9") { tipSplajna = 1 - tipSplajna; }
    if (k === "0") { prikazKrivu = !prikazKrivu; }
    if (k === "q") { tau = tau === 0.5 ? 1 : (tau === 1 ? 0 : 0.5); }
    if (k === "m") { rezimTerena = (rezimTerena + 1) % 3; primeniTeren(); }
    if (k === "n") { uporediKrive(); skokoviSvihSplajnova(); }
});

// =====================================================================================
// MENI (Tab): statistika na vrhu, opcije grupisane po oblastima
// =====================================================================================
function zaobljen(c, x, y, w, h, r) {
    c.beginPath();
    if (c.roundRect) c.roundRect(x, y, w, h, r); else { c.moveTo(x, y); c.lineTo(x + w, y); c.lineTo(x + w, y + h); c.lineTo(x, y + h); }
    c.fill();
}
const BOJE_FAZA = { senke: "#7c8cff", telo: "#3fb6a8", krzno: "#e0a03a", pramenovi: "#e0607e", ostalo: "#8a8f98" };
function stavkeMenija() {
    const DA = v => [v ? "uklj." : "isklj.", v ? 1 : 0];
    const BR = v => [String(v), 2];
    const TX = v => [v, 2];
    return [
        ["Kamera", [
            ["W A S D", "kretanje", null], ["Shift Ctrl", "gore / dole", null], ["klik", "zakljucaj mis", null],
            ["C", "kamera po splajnu", TX(["isklj.", "parametar t", "konst. brzina"][kameraSplajn])],
            ["9", "tip splajna", TX(tipSplajna === 0 ? "Katmul-Rom" : "B-splajn")],
            ["Q", "napetost tau", BR(tau)], ["0", "prikazi krivu", DA(prikazKrivu)],
        ]],
        ["Svetlo i senke", [
            ["L", "pauza svetla", DA(svetlost_model.pauza)], ["strelice", "orbita svetla", null], ["desni klik", "svetlo na tacku", null],
            ["H", "nijansa", BR(svetlost_model.nijansa + "\u00b0")], ["J", "zasicenost", BR(svetlost_model.zasicenost)],
            ["2", "drugo svetlo", DA(drugo_svetlo.ukljuceno)], ["Space", "reflektor", DA(svetlost_model.reflektor)],
            ["- =", "ugao reflektora", BR(svetlost_model.ugaoSpolja + "\u00b0")],
            ["R", "senke zracima", DA(senke_zraci)], ["P", "projektivne senke", DA(senke_proj)], ["B", "BVH dubina", BR(bvhDubina)],
        ]],
        ["Materijal i slika", [
            ["[ ]", "sjajnost", BR(materijal.sjajnost)], ["K", "gama", DA(gama)], ["T", "tonsko preslikavanje", DA(tonsko)],
            ["E", "neravnine", DA(neravnine)], ["Z X", "jacina neravnina", BR(kNeravnina.toFixed(1))],
            ["Y", "model dlake", TX(["Blin-Fong", "Kajia-Kej", "KK, 2 odsjaja"][kaiaKej])],
            ["4", "analiza mreze", TX(["isklj.", "zicani model", "valence"][prikazMere])],
        ]],
        ["Krzno", [
            ["F", "krzno (ljuske)", DA(krzno)], ["5 6", "broj ljuski", TX(brLjuski + (efLjuski !== brLjuski && krzno ? " (" + efLjuski + ")" : ""))],
            ["7 8", "duzina dlake", BR(duzinaDlaka.toFixed(3))], ["V", "gravitacija", DA(gravOn)], ["I", "vetar", DA(vetarOn)],
            ["U", "peraja na obrisu", DA(peraja)], ["O", "optimizacije", DA(optKrzno)],
        ]],
        ["Krive i povrsi", [
            ["G", "Bezjeovi pramenovi", DA(pramenovi)], ["1", "broj pramenova", BR(IZBOR_PRAMENOVA[izborPramenova])],
            ["3", "racunanje krive", TX(["Horner", "de Kasteljau", "rekurzivna podela"][metodKrive])],
            ["M", "teren", TX(["ravan pod", "Bezjeova povrs", "povrs + mreza"][rezimTerena])],
            ["N", "merenja (konzola)", null],
        ]],
    ];
}
function nacrtajMeni(dt) {
    const c = ctx;
    const x0 = 12, y0 = 12, sirina = prikazMeni ? 600 : 330;
    const fps = 1 / Math.max(dt || 0.016, 0.001);
    // --- zaglavlje sa statistikom ---
    let visina = 86 + (poslednjiKlik ? 16 : 0);
    let redovi = [];
    if (prikazMeni) {
        const grupe = stavkeMenija();
        const kol = [[], []];
        let vis = [0, 0];
        for (const g of grupe) {
            const k = vis[0] <= vis[1] ? 0 : 1;
            kol[k].push(g); vis[k] += 38 + g[1].length * 19;
        }
        redovi = kol;
        visina += 14 + Math.max(vis[0], vis[1]) + 22;
    }
    c.fillStyle = "rgba(14, 16, 22, 0.86)";
    zaobljen(c, x0, y0, sirina, visina, 10);
    c.fillStyle = "rgba(255, 255, 255, 0.08)";
    zaobljen(c, x0, y0, sirina, 30, 10);

    c.textAlign = "left";
    c.font = "bold 13px sans-serif"; c.fillStyle = "#e8eaee";
    c.fillText("Softverski rasterizer \u2014 kengur", x0 + 12, y0 + 20);
    c.font = "bold 13px monospace";
    c.fillStyle = fps >= 20 ? "#6ee7a0" : (fps >= 8 ? "#f2c14e" : "#f07167");
    c.textAlign = "right";
    c.fillText(fps.toFixed(0) + " FPS  " + (vremena.ukupno).toFixed(0) + " ms", x0 + sirina - 12, y0 + 20);
    c.textAlign = "left";

    // traka vremena po fazama
    const tx = x0 + 12, ty = y0 + 40, tw = sirina - 24, th = 8;
    c.fillStyle = "rgba(255,255,255,0.08)"; zaobljen(c, tx, ty, tw, th, 4);
    const ukupno = Math.max(1, vremena.senke + vremena.telo + vremena.krzno + vremena.pramenovi + vremena.ostalo);
    let px = tx;
    for (const kljuc of ["senke", "telo", "krzno", "pramenovi", "ostalo"]) {
        const w = tw * vremena[kljuc] / ukupno;
        if (w > 0.5) { c.fillStyle = BOJE_FAZA[kljuc]; c.fillRect(px, ty, w, th); }
        px += w;
    }
    c.font = "11px monospace";
    let lx = tx;
    for (const kljuc of ["senke", "telo", "krzno", "pramenovi", "ostalo"]) {
        c.fillStyle = BOJE_FAZA[kljuc]; c.fillRect(lx, ty + 15, 7, 7);
        c.fillStyle = "#b8bdc7";
        const t = kljuc + " " + vremena[kljuc].toFixed(0);
        c.fillText(t, lx + 10, ty + 22);
        lx += 14 + t.length * 6.6;
    }
    c.fillStyle = "#8b919c";
    if (senkeIzKesa) c.fillText(`senke iz kesa (svetlo miruje)   peraja ${krzno && peraja ? brPeraja : 0}   pramenova ${pramenovi ? Math.min(brKorena, IZBOR_PRAMENOVA[izborPramenova]) : 0}`, tx, ty + 40);
    else c.fillText(`zraka ${stat.zraka}  cvorova ${stat.cvorova}  testova ${stat.testova}  (bez BVH: ${stat.zraka * brTrouglovaKengura})`, tx, ty + 40);
    let y = ty + 40;
    if (poslednjiKlik) { y += 16; c.fillStyle = "#9fd3ff"; c.fillText(poslednjiKlik, tx, y); }

    if (!prikazMeni) {
        c.fillStyle = "#6b7280"; c.font = "11px sans-serif";
        c.fillText("Tab \u2014 sve opcije", tx, y0 + visina - 6);
        return;
    }
    // --- dve kolone sa grupama ---
    const kolX = [x0 + 12, x0 + 12 + (sirina - 24) / 2 + 6], kolW = (sirina - 24) / 2 - 6;
    for (let k = 0; k < 2; k++) {
        let yy = y + 26;
        for (const [naslov, stavke] of redovi[k]) {
            c.font = "bold 11px sans-serif"; c.fillStyle = "#f2c14e";
            c.fillText(naslov.toUpperCase(), kolX[k], yy);
            yy += 8;
            for (const [taster, opis, vr] of stavke) {
                yy += 19;
                c.font = "10px monospace";
                const tw2 = Math.max(18, taster.length * 6.2 + 10);
                c.fillStyle = "rgba(255,255,255,0.12)"; zaobljen(c, kolX[k], yy - 12, tw2, 15, 3);
                c.fillStyle = "#e8eaee"; c.textAlign = "center"; c.fillText(taster, kolX[k] + tw2 / 2, yy - 1);
                c.textAlign = "left"; c.font = "11px sans-serif"; c.fillStyle = "#c9ced6";
                c.fillText(opis, kolX[k] + 76, yy - 1);
                if (vr) {
                    const [tekst, vrsta] = vr;
                    c.font = "10px monospace";
                    const bw = tekst.length * 6.2 + 10, bx = kolX[k] + kolW - bw;
                    c.fillStyle = vrsta === 1 ? "rgba(110,231,160,0.18)" : (vrsta === 0 ? "rgba(255,255,255,0.06)" : "rgba(124,140,255,0.16)");
                    zaobljen(c, bx, yy - 12, bw, 15, 7);
                    c.fillStyle = vrsta === 1 ? "#6ee7a0" : (vrsta === 0 ? "#7d8490" : "#b7c0ff");
                    c.textAlign = "center"; c.fillText(tekst, bx + bw / 2, yy - 1); c.textAlign = "left";
                }
            }
            yy += 30;
        }
    }
    c.font = "11px sans-serif"; c.fillStyle = "#6b7280";
    c.fillText("Tab \u2014 sakrij meni", x0 + 12, y0 + visina - 8);
}


let prethodno = performance.now();
let svetlo = {x:0.7,y: 0.6,z: -0.7}
function frame() {
    const sada = performance.now();
    const dt = Math.min((sada - prethodno) / 1000, 0.1);
    prethodno = sada;


   
 const speed = 5* dt;


    const fx = Math.sin(cam.yaw), fz = Math.cos(cam.yaw);   // forward
    const rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);  // right
    if (keys.has("w")) { cam.x += fx * speed; cam.z += fz * speed; }
    if (keys.has("s")) { cam.x -= fx * speed; cam.z -= fz * speed; }
    if (keys.has("d")) { cam.x += rx * speed; cam.z += rz * speed; }
    if (keys.has("a")) { cam.x -= rx * speed; cam.z -= rz * speed; }
    if (keys.has("arrowup"))   { svetlost_model.visina_H += speed}
    if (keys.has("arrowdown"))   { svetlost_model.visina_H -= speed }
    if (keys.has("arrowleft"))   { svetlost_model.polupr_R += speed }
    if (keys.has("arrowright"))   { svetlost_model.polupr_R -= speed }
    svetlost_model.polupr_R = Math.max(1, svetlost_model.polupr_R);
   
if (keys.has("control")) { cam.y -= speed; }
if (keys.has("shift")) { cam.y += speed; }
    if (kameraSplajn > 0) pomeriKameruPoSplajnu(dt);   // KORAK 24
    

    let cosY = Math.cos(-cam.yaw);
    let sinY = Math.sin(-cam.yaw);

    let cosP = Math.cos(-cam.pitch);
    let sinP = Math.sin(-cam.pitch);
    kCosY = cosY; kSinY = sinY; kCosP = cosP; kSinP = sinP;
    zMinKengura = Infinity;

    for (let i = 0; i < vs.length;i++) {
        let x = vs[i].x - cam.x;
        let y = vs[i].y - cam.y;
        let z = vs[i].z - cam.z;
        const x0 = x*cosY + z*sinY;
        const z1 = -x*sinY + z*cosY;
        const y2 = y*cosP - z1*sinP;
        const z2 = y*sinP + z1*cosP;
        kamX[i] = x0;
        kamY[i] = y2;
        kamZ[i] = z2;
        if (i < brTemenaKengura && z2 >= NEAR && z2 < zMinKengura) zMinKengura = z2;
        if (z2 >= NEAR) {
            ekrX[i] = (x0*f/z2 +1) / 2* img.width;
            ekrY[i] = (1 - (y2*f/z2 +1) / 2) * img.height;
        }
    }

 
    //svetlo

    if (!svetlost_model.rucno) {   // KORAK 16: kad je svetlo postavljeno klikom, orbita se ne racuna
    if (svetlost_model.pauza != true) {
        svetlost_model.ugao_orbite+= svetlost_model.brzina * dt;
    }

    svetlost_model.pozicija.x = cX + (svetlost_model.polupr_R * Math.cos(svetlost_model.ugao_orbite));
    svetlost_model.pozicija.z = cZ + (svetlost_model.polupr_R * Math.sin(svetlost_model.ugao_orbite));
    svetlost_model.pozicija.y = cY + svetlost_model.visina_H;
    }

    const dsx = cX - svetlost_model.pozicija.x;
    const dsy = cY - svetlost_model.pozicija.y;
    const dsz = cZ - svetlost_model.pozicija.z;
    const duzinaXYZ = Math.sqrt((Math.pow(dsx,2)) +  (Math.pow(dsy,2)) + Math.pow(dsz,2))
    svetlost_model.pravac.x = (dsx / duzinaXYZ)
    svetlost_model.pravac.y = (dsy / duzinaXYZ)
    svetlost_model.pravac.z = (dsz / duzinaXYZ)
    

    const bs = hsvURgb(svetlost_model.nijansa, svetlost_model.zasicenost, 1);
    svetlost_model.boja.r = bs.r; svetlost_model.boja.g = bs.g; svetlost_model.boja.b = bs.b;





        clear();                           

    
        stat.zraka = 0; stat.cvorova = 0; stat.testova = 0;
        const t0 = performance.now();
        // senke i svetlo poda preracunavaju se samo kada se svetlo promeni (taster O iskljucuje kes)
        const potpis = potpisSvetla();
        if (!optKrzno || potpis !== kesPotpis) {
            if (senke_zraci) {
                izracunajVidljivost();
                izracunajSenkePoda();
            } else {
                vidljivost.fill(1);
                senkePoda.fill(1);
            }
            // KORAK 14: svetlo u temenima poda (KORAK 25: normala poda je normala terena)
            trenutniMaterijal = materijalPoda;
            trenutnaVidljivost = 1;
            for (let i = brTemenaKengura; i < vs.length; i++) {
                const nP = trouglovi.normaleTemena[i];
                osvetliPiksel(vs[i].x, vs[i].y, vs[i].z, nP.x, nP.y, nP.z, 0, 0, 0);
                svetloPoda[3*i] = rezultat.r; svetloPoda[3*i+1] = rezultat.g; svetloPoda[3*i+2] = rezultat.b;
            }
            kesPotpis = potpis;
            senkeIzKesa = false;
        } else {
            senkeIzKesa = true;
        }
        if (krzno || pramenovi) {
            osvetliTemenaKrzna();
        }
        const t1 = performance.now();
        zabeleziVreme("senke", t1 - t0);

    for (let t=0;t< fs.length;t++) {
            const face = fs[t];
            const auv = vts[fts[t][0]];
            const buv = vts[fts[t][1]];
            const cuv = vts[fts[t][2]];


                      
    const i0 = face[0];
    const i1 = face[1];
    const i2 = face[2];

        
    const e1x = kamX[i1] - kamX[i0];
    const e1y = kamY[i1] - kamY[i0];
    const e1z = kamZ[i1] - kamZ[i0];



 
    const e2x = kamX[i2] - kamX[i1];
    const e2y = kamY[i2] - kamY[i1];
    const e2z = kamZ[i2] - kamZ[i1];


    const fNX = e1y*e2z - e1z*e2y;
    const fNY = e1z*e2x - e1x*e2z;
    const fNZ = e1x*e2y - e1y*e2x;

    const odvracen = fNX*kamX[i0] + fNY*kamY[i0] + fNZ*kamZ[i0] > 0;
    if (t < brTrouglovaKengura) liceT[t] = odvracen ? 0 : 1;   // za peraja na obrisu (KORAK 22b)
    if (odvracen)  {
        continue;
    }





    if (kamZ[i0] < NEAR && kamZ[i1] < NEAR && kamZ[i2] < NEAR) {
        continue;
    }


     if (kamZ[i0] >= NEAR && kamZ[i1] >= NEAR && kamZ[i2] >= NEAR) {
        upisivanjeuObj(objA,i0,auv);
        upisivanjeuObj(objB,i1,buv);
        upisivanjeuObj(objC,i2,cuv);
        if(t>= brTrouglovaKengura) {
            trougao.mat = 1;
        } else {
            trougao.mat = 0;
        }

        trougao.id = t;
        fillTriangle(trougao);
         continue;
        
    }
                      
                       let delovi = [];
            let poligon = [];

            
            let a = { 
                x: kamX[i0],
                y: kamY[i0],
                z: kamZ[i0],
                u: auv.u, 
                v: auv.v, 
                wx: vs[face[0]].x,
                wy: vs[face[0]].y,
                wz: vs[face[0]].z,
                nx: trouglovi.normaleTemena[face[0]].x,
                ny: trouglovi.normaleTemena[face[0]].y,
                nz: trouglovi.normaleTemena[face[0]].z,
                vid: vidljivost[face[0]],
                lr: svetloPoda[3*face[0]], lg: svetloPoda[3*face[0]+1], lb: svetloPoda[3*face[0]+2],
                tx: (face[0] >= brTemenaKengura) ? 0 : (tanX[face[0]]),
                ty: (face[0] >= brTemenaKengura) ? 0 : (tanY[face[0]]),
                tz: (face[0] >= brTemenaKengura) ? 0 : (tanZ[face[0]]),
                tw: (face[0] >= brTemenaKengura) ? 0 : (tanW[face[0]]),
                          
            };





            let b = { 
                x: kamX[i1],
                y: kamY[i1],
                z: kamZ[i1], 
                u: buv.u, 
                v: buv.v ,
                 wx: vs[face[1]].x,
                wy: vs[face[1]].y,
                wz: vs[face[1]].z,
                nx: trouglovi.normaleTemena[face[1]].x,
                ny: trouglovi.normaleTemena[face[1]].y,
                nz: trouglovi.normaleTemena[face[1]].z,
                vid: vidljivost[face[1]],
                lr: svetloPoda[3*face[1]], lg: svetloPoda[3*face[1]+1], lb: svetloPoda[3*face[1]+2],
                tx: (face[1] >= brTemenaKengura) ? 0 : (tanX[face[1]]),
                ty: (face[1] >= brTemenaKengura) ? 0 : (tanY[face[1]]),
                tz: (face[1] >= brTemenaKengura) ? 0 : (tanZ[face[1]]),
                tw: (face[1] >= brTemenaKengura) ? 0 : (tanW[face[1]]),
               
                };
                    


                  let c = { 
                     
                x: kamX[i2],
                y: kamY[i2],
                z: kamZ[i2], 
                u: cuv.u, 
                v: cuv.v , 
                wx: vs[face[2]].x,
                wy: vs[face[2]].y,
                wz: vs[face[2]].z,
                nx: trouglovi.normaleTemena[face[2]].x,
                ny: trouglovi.normaleTemena[face[2]].y,
                nz: trouglovi.normaleTemena[face[2]].z,
                vid: vidljivost[face[2]],
                lr: svetloPoda[3*face[2]], lg: svetloPoda[3*face[2]+1], lb: svetloPoda[3*face[2]+2],
                tx: (face[2] >= brTemenaKengura) ? 0 : (tanX[face[2]]),
                ty: (face[2] >= brTemenaKengura) ? 0 : (tanY[face[2]]),
                tz: (face[2] >= brTemenaKengura) ? 0 : (tanZ[face[2]]),
                tw: (face[2] >= brTemenaKengura) ? 0 : (tanW[face[2]]),
               
                  };





                let arr = [a,b,c];



                for (let i = 0; i< 3;i++) {
                    let p = arr[i];
                    let q = arr[(i+1) % 3];
                    if (p.z >= NEAR) {
                        poligon.push(p)
                    }
                    if ((p.z >= NEAR) !== (q.z >= NEAR)) {
                        poligon.push(presek(p,q))
                    }
                }
                    delovi.push({ a: poligon[0], b: poligon[1], c: poligon[2] 
                    })
                    




                  if (poligon.length == 4) {
                    delovi.push({ a: poligon[0], b: poligon[2], c: poligon[3] 
                    })
                    }

                
                      
                    for( let deo of delovi ) {
                    // lista.push({
                    //       mat: t >= brTrouglovaKengura ? 1 : 0,
                    //       id: t,
                    //       a: {
                    //         ...deo.a,
                    //         ...screen(project(deo.a)), 
                    //         },
                    //
                    //         b: {
                    //         ...deo.b,
                    //         ...screen(project(deo.b)), 
                    //         },
                    //
                    //         c: {
                    //         ...deo.c,
                    //         ...screen(project(deo.c)), 
                    //         },
                    //
                    //
                    // })
                       
                       popunjavanje(objA,deo.a);
                       popunjavanje(objB,deo.b);
                       popunjavanje(objC,deo.c);

                  if(t>= brTrouglovaKengura) {
                     trougao.mat = 1;
                    } else {
                         trougao.mat = 0;
                     }

                     trougao.id = t;
                     fillTriangle(trougao);
                     continue;



                    }
        }
            

        const t2 = performance.now();
        zabeleziVreme("telo", t2 - t1);
        const vreme = performance.now() / 1000;
        if (krzno) nacrtajKrzno(vreme);          // KORAK 22 i 22b
        const t3 = performance.now();
        zabeleziVreme("krzno", t3 - t2);
        if (pramenovi) nacrtajPramenove(vreme);  // KORAK 23
        const t4 = performance.now();
        zabeleziVreme("pramenovi", t4 - t3);



        for(let i = 0;i< zBuff.length;i++) {

        
        if(matBuff[i] === 255) {
            continue;
        } else if (matBuff[i] === 2) {
           piks32[i] = 255 << 24 | 80 << 16 | 255 << 8 | 80;
        } else {
            let rv = izlaz(bojaRBuff[i]);
            let gv = izlaz(bojaGBuff[i]);
            let bv = izlaz(bojaBBuff[i]);
            piks32[i] = 255 << 24 | bv << 16 | gv << 8 | rv;

        }
        

        }

         if (senke_proj) nacrtajProjektivneSenke();
         // if (senke_zraci) senkeZracimaNaPodu();
         const msSenke = performance.now() - t0;
         if (bvhDubina > 0) nacrtajBVH();
         nacrtajSvetlo(svetlost_model);
            if (prikazMere === 1 ) {
                nacrtajAnalizu();
            }
            if (prikazMere === 2) {
                nacrtajValencu();
            }



         if (drugo_svetlo.ukljuceno) nacrtajSvetlo(drugo_svetlo);
         if (prikazKrivu) nacrtajSplajn();                  // KORAK 24
         if (rezimTerena === 2) nacrtajKontrolnuMrezu();    // KORAK 25
            ctxSmall.putImageData(img, 0, 0);
            ctx.drawImage(small, 0, 0, grafika.width,grafika.height);
            const t5 = performance.now();
            zabeleziVreme("ostalo", t5 - t4);
            zabeleziVreme("ukupno", t5 - sada);
            nacrtajMeni(dt);
            // nisan u sredini ekrana dok je mis zakljucan (desni klik bira tu tacku)
            if (document.pointerLockElement === grafika) {
                ctx.fillStyle = "#50FF50";
                ctx.fillRect(grafika.width / 2 - 6, grafika.height / 2, 13, 1);
                ctx.fillRect(grafika.width / 2, grafika.height / 2 - 6, 1, 13);
            }
            requestAnimationFrame(frame);

}
  let tex;

const image = new Image();
image.onload = () => {
    const c = document.createElement("canvas");
    c.width = image.width;
    c.height = image.height;
    const cx = c.getContext("2d");
    cx.drawImage(image,0,0);
    tex = cx.getImageData(0,0,c.width,c.height);

    requestAnimationFrame(frame)
}
    image.onerror = () => console.log("Slika nije učitana, proveri ime i putanju");
    image.src = "Kangaroo_texture.png";



grafika.addEventListener("click", () => grafika.requestPointerLock());

let oznacenTrougao = -1;
let poslednjiKlik = "";
function klikNaPiksel(px, py) {
    const d = smerIzKamere(px, py);
    stat.testova = 0;
    const pogodak = presekBVH(cam.x, cam.y, cam.z, d.x, d.y, d.z, 1e-6, Infinity, false);
    let t = pogodak ? pogodak.t : Infinity;
    let normala = pogodak ? trouglovi.normale[pogodak.trougao] : null;
    let naPodu = false;
    if (d.y < 0) {                                   // presek sa ravni poda
        const tp = (yPod - cam.y) / d.y;
        const X = cam.x + tp * d.x, Z = cam.z + tp * d.z;
        if (tp < t && Math.abs(X - cX) <= podPola && Math.abs(Z - cZ) <= podPola) {
            t = tp; normala = { x: 0, y: 1, z: 0 }; naPodu = true;
        }
    }
    if (t === Infinity) { poslednjiKlik = "promasaj"; return null; }
    const P = { x: cam.x + t * d.x, y: cam.y + t * d.y, z: cam.z + t * d.z };
    // normala mora gledati ka kameri
    if (normala.x * d.x + normala.y * d.y + normala.z * d.z > 0) normala = { x: -normala.x, y: -normala.y, z: -normala.z };
    const odmak = 0.35 * velicina;
    svetlost_model.rucno = true;
    svetlost_model.pozicija.x = P.x + normala.x * odmak;
    svetlost_model.pozicija.y = P.y + normala.y * odmak;
    svetlost_model.pozicija.z = P.z + normala.z * odmak;
    oznacenTrougao = (pogodak && !naPodu) ? pogodak.trougao : -1;
    poslednjiKlik = naPodu ? `pogodak: pod, t = ${t.toFixed(2)}`
                           : `pogodak: trougao #${pogodak.trougao}, t = ${t.toFixed(2)}, testova: ${stat.testova}`;
    console.log(poslednjiKlik);
    return { P, t, naPodu, trougao: oznacenTrougao };
}

grafika.addEventListener("contextmenu", e => {
    e.preventDefault();                                 // bez menija pregledaca
    let px, py;
    if (document.pointerLockElement === grafika) {      // mis zakljucan: tacka u sredini ekrana
        px = img.width / 2; py = img.height / 2;
    } else {                                            // platno je razvuceno CSS-om -> preracunaj u piksele platna     
      px = e.offsetX * img.height / grafika.clientHeight
       py = e.offsetY * img.height / grafika.clientHeight
    }

     klikNaPiksel(Math.floor(px), Math.floor(py));
});
document.addEventListener("mousemove", e => {
    if (document.pointerLockElement !== grafika) return;
    cam.yaw   += e.movementX * 0.0003;
    cam.pitch += e.movementY * 0.0003;
    cam.pitch = Math.max(-1.5, Math.min(1, cam.pitch));
});
