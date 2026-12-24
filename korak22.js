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
let kaiaKej = false;
let alfaKrzno = 0.6;
let krzno = false;
let brLjuski = 16;
let prikazMeni = false;
let senkePoda = new Float32Array(N*N);
console.log(senkePoda)
let msKrzna = 0;

function da(b) { return b ? "uklj." : "isklj."; }

function nacrtajMeni(dt) {
    const redovi = [];

    // statistika (uvek vidljiva)
    redovi.push(`FPS ${(1 / Math.max(dt, 0.001)).toFixed(0)}   zraka ${stat.zraka}   cvorova ${stat.cvorova}`);
    redovi.push(`testova trougla ${stat.testova}   (bez BVH: ${stat.zraka * brTrouglovaKengura})`);
    if (krzno) redovi.push(`krzno: ${msKrzna.toFixed(1)} ms, ${brLjuski} ljuski`);
    if (poslednjiKlik) redovi.push(poslednjiKlik);

    if (prikazMeni) {
        redovi.push("");
        redovi.push("W A S D, Shift, Ctrl   kretanje kamere");
        redovi.push("mis (klik)              zakljucaj pogled");
        redovi.push("desni klik              svetlo na tacku");
        redovi.push(`L        svetlo pauza: ${da(svetlost_model.pauza)}`);
        redovi.push("strelice visina / poluprecnik orbite");
        redovi.push(`H        nijansa svetla: ${svetlost_model.nijansa}`);
        redovi.push(`J        zasicenost: ${svetlost_model.zasicenost}`);
        redovi.push(`2        drugo svetlo: ${da(drugo_svetlo.ukljuceno)}`);
        redovi.push(`Space    reflektor: ${da(svetlost_model.reflektor)}`);
        redovi.push(`- =      ugao reflektora: ${svetlost_model.ugaoSpolja}`);
        redovi.push(`[ ]      sjajnost: ${materijal.sjajnost}`);
        redovi.push(`K        gama: ${da(gama)}`);
        redovi.push(`T        tonsko preslikavanje: ${da(tonsko)}`);
        redovi.push(`P        projektivne senke: ${da(senke_proj)}`);
        redovi.push(`R        senke zracima: ${da(senke_zraci)}`);
        redovi.push(`B        BVH dubina: ${bvhDubina}`);
        redovi.push("N        uporedi brzinu (konzola)");
        redovi.push(`4        analiza mreze: ${["isklj.", "zicani model", "valence"][prikazMere]}`);
        redovi.push(`E        neravnine: ${da(neravnine)}`);
        redovi.push(`Z X      jacina neravnina: ${kNeravnina.toFixed(1)}`);
        redovi.push(`Y        Kajia-Kej: ${da(kaiaKej)}`);
        redovi.push(`F        krzno: ${da(krzno)}`);
        redovi.push(`5 6      broj ljuski: ${brLjuski}`);
        redovi.push(`7 8      duzina dlake: ${duzinaDlaka.toFixed(3)}`);
        redovi.push(`I        gravitacija: ${da(gravOn)}`);
        redovi.push(`V        vetar: ${da(vetarOn)}`);
        redovi.push("Tab      sakrij meni");
    } else {
        redovi.push("Tab: meni");
    }

    // okvir
    const vis = 14;
    ctx.font = "11px monospace";
    let sirina = 0;
    for (const r of redovi) sirina = Math.max(sirina, ctx.measureText(r).width);
    ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
    ctx.fillRect(6, 6, sirina + 16, redovi.length * vis + 10);

    // tekst
    ctx.fillStyle = "#50FF50";
    for (let i = 0; i < redovi.length; i++) {
        ctx.fillText(redovi[i], 14, 20 + i * vis);
    }
}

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
    statMreze.najveci_odnos = odnos;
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
        svetlost_model.ugaoSpolja = Math.max(5,svetlost_model.ugaoSpolja +5)
        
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
        kaiaKej = !kaiaKej;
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
       



    for(let y=minY;y<= maxY;y++) {
        for(let x=minX;x<= maxX;x++) {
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

                if (dT < 0.5 && (tanTrX[id] !== 0 || tanTrY[id] !== 0 || tanTrZ[id] !== 0))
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
    kvadriranja: 5,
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
    let ugao = (i*2*Math.PI)/2;
    let obj = {
        x: cX + R * Math.cos(ugao),
        y: cY + velicina *(0.3+0.4*Math.sin(2*ugao)),
        z: cZ + R * Math.sin(ugao),
        
    }
    kontrolneTacke.push(obj);
}

let kameraSplajn = false;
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

function tackaSplajna(t) {
    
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
               const y = yPod;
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
    kk = (kaiaKej === true && trenutniMaterijal===materijal) ?  true :  false;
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
    let odsjaj = 0;
    if (trenutniMaterijal.kodsjaj > 0) {        
        let promenljivaOdsjaja;
        let hx = lx + vx, hy = ly + vy, hz = lz + vz;
        const dh = Math.sqrt(hx*hx + hy*hy + hz*hz);
        hx /= dh; hy /= dh; hz /= dh
        if(kk) {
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
    const ks = trenutniMaterijal.kodsjaj * slabljenje * odsjaj * vid * samoSenka*0.3;
    rezultat.r += kd * s.boja.r;  rezultat.sr += ks * s.boja.r;
    rezultat.g += kd * s.boja.g;  rezultat.sg += ks * s.boja.g;
    rezultat.b += kd * s.boja.b;  rezultat.sb += ks * s.boja.b;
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
    

    let cosY = Math.cos(-cam.yaw);
    let sinY = Math.sin(-cam.yaw);

    let cosP = Math.cos(-cam.pitch);
    let sinP = Math.sin(-cam.pitch);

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
        if (kesStanje === false) {

         
        if (senke_zraci) {
            izracunajVidljivost(); 
            izracunajSenkePoda();
        }
            else {
                vidljivost.fill(1);
                senkePoda.fill(1);
            }
        // KORAK 14: svetlo u temenima poda (normala poda je (0, 1, 0))
        trenutniMaterijal = materijalPoda;
        trenutnaVidljivost = 1;   // KORAK 15: senke na podu se racunaju zracima po pikselu 
        }
        for (let i = brTemenaKengura; i < vs.length; i++) {
            osvetliPiksel(vs[i].x, vs[i].y, vs[i].z, 0, 1, 0);
            svetloPoda[3*i] = rezultat.r; svetloPoda[3*i+1] = rezultat.g; svetloPoda[3*i+2] = rezultat.b;
        }
        // (od koraka 13 sve se racuna po pikselu, pa svetlina po temenu vise ne treba)
    
            if (krzno) {
                osvetliTemenaKrzna();

            }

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

    if (fNX*kamX[i0] + fNY*kamY[i0] + fNZ*kamZ[i0] >0)  {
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
            

        if (krzno) {
            let vreme = performance.now() / 1000;
            for(let k  =1;k<=brLjuski;k++) {
                let h = k/brLjuski;
                temenaLjuske(h,vreme);
                for (let t = 0;t< brTrouglovaKengura;t++) {
                    fillLjuska(fs[t][0],fs[t][1],fs[t][2],vts[fts[t][0]], vts[fts[t][1]],vts[fts[t][2]], h)
                }
            }
        }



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
            ctxSmall.putImageData(img, 0, 0);
            ctx.drawImage(small, 0, 0, grafika.width,grafika.height);
            nacrtajMeni()
            if (poslednjiKlik) ctx.fillText(poslednjiKlik, 8, 44);
            // nisan u sredini ekrana dok je mis zakljucan (desni klik bira tu tacku)
            if (document.pointerLockElement === grafika) {
                ctx.fillRect(small.width / 2 - 6, grafika.height / 2, 13, 1);
                ctx.fillRect(small.width / 2, grafika.height / 2 - 6, 1, 13);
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
