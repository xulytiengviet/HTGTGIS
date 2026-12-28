// Generated from engine/raster.cpp by node build.mjs
// Shared numeric kernel. Coordinates are pixel edges. All buffers are caller-owned.
// bg and out: 512x384 RGBA. face: 720 x height RGBA. ids and mask: 8-bit ordinals.
// full and cover: 512x384, unoccluded ordinal and visible plate support (1 hidden, 2 visible).
// m maps undistorted screen edges to unit plate coordinates.
export function raster(bg,face,ids,out,full,mask,cover,m,height,darkness,boost,glare,block,lens,skew,dust,seed) {
    for (let y=0; y<384; ++y) {
        for (let x=0; x<512; ++x) {
            let i=y*512+x;
            let dx=x+.5-256;
            let dy=y+.5-192;
            let r2=(dx*dx+dy*dy)/102400;
            let X=256+dx*(1+lens*r2)+skew*dy;
            let Y=192+dy*(1+lens*r2);
            let z=m[6]*X+m[7]*Y+m[8];
            let u=(m[0]*X+m[1]*Y+m[2])/z;
            let v=(m[3]*X+m[4]*Y+m[5])/z;
            let inside=u>=0 && v>=0 && u<1 && v<1;
            let hidden=inside && block>0 && u>=1-block+.035*(v-.5)*(1-block);
            cover[i]=inside?(hidden?1:2):0;
            let sx=inside?Math.trunc(u*720):0;
            let sy=inside?Math.trunc(v*height):0;
            full[i]=inside?ids[sy*720+sx]:0;
            mask[i]=hidden?0:full[i];
            let a=u*720-.5;
            let b=v*height-.5;
            if (!(a>=0 && a<719)) a=a>=719?718.999:0;
            if (!(b>=0 && b<height-1)) b=b>=height-1?height-1.001:0;
            let l=Math.trunc(a);
            let t=Math.trunc(b);
            let fx=a-l;
            let fy=b-t;
            let hot=(u-.69)*(u-.69)*49+(v-.34)*(v-.34)*4;
            let dirt=((x*73+y*101+seed%991)*(x*11+y*13+5))%997;
            for (let c=0;c<3;++c) {
                let bx=Math.trunc(X+(c-1)*lens*dx*.12);
                let by=Math.trunc(Y);
                bx=bx<0?0:(bx>511?511:bx);
                by=by<0?0:(by>383?383:by);
                let val=bg[4*(by*512+bx)+c]*(1-.82*darkness);
                if (inside) {
                    let p=4*(t*720+l)+c;
                    val=(face[p]*(1-fx)+face[p+4]*fx)*(1-fy)
                       +(face[p+2880]*(1-fx)+face[p+2884]*fx)*fy;
                    val=val*(1-.6*darkness+boost*darkness)+glare*340/(1+hot*hot);
                    if (dirt<dust*50) val=val*.55+25;
                    if (hidden) val=39+c*4+dirt*.017;
                }
                val=val*(1-.13*r2);
                out[4*i+c]=Math.trunc(val<0?0:(val>255?255:val+.5));
            }
            out[i*4+3]=255;
        }
    }
}

export function motion(src,dst,length,slope) {
    for (let y=0;y<384;++y) {
        for (let x=0;x<512;++x) {
            for (let c=0;c<3;++c) {
                let sum=0;
                for (let j=-length;j<=length;++j) {
                    let xx=x+j;
                    let yy=y+Math.trunc(j*slope);
                    xx=xx<0?0:(xx>511?511:xx);
                    yy=yy<0?0:(yy>383?383:yy);
                    sum+=src[4*(yy*512+xx)+c];
                }
                dst[4*(y*512+x)+c]=Math.trunc(sum/(2.0*length+1));
            }
            dst[4*(y*512+x)+3]=255;
        }
    }
}
