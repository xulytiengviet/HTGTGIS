// Shared numeric kernel. Coordinates are pixel edges. All buffers are caller-owned.
// bg and out: 512x384 RGBA. face: 720 x height RGBA. ids and mask: 8-bit ordinals.
// full and cover: 512x384, unoccluded ordinal and visible plate support (1 hidden, 2 visible).
// m maps undistorted screen edges to unit plate coordinates.
extern "C" void raster(const unsigned char* bg, const unsigned char* face,
    const unsigned char* ids, unsigned char* out, unsigned char* full,
    unsigned char* mask, unsigned char* cover, const double* m,
    int height, double darkness, double boost, double glare, double block,
    double lens, double skew, double dust, int seed) {
    for (int y=0; y<384; ++y) {
        for (int x=0; x<512; ++x) {
            int i=y*512+x;
            double dx=x+.5-256;
            double dy=y+.5-192;
            double r2=(dx*dx+dy*dy)/102400;
            double X=256+dx*(1+lens*r2)+skew*dy;
            double Y=192+dy*(1+lens*r2);
            double z=m[6]*X+m[7]*Y+m[8];
            double u=(m[0]*X+m[1]*Y+m[2])/z;
            double v=(m[3]*X+m[4]*Y+m[5])/z;
            bool inside=u>=0 && v>=0 && u<1 && v<1;
            bool hidden=inside && block>0 && u>=1-block+.035*(v-.5)*(1-block);
            cover[i]=inside?(hidden?1:2):0;
            int sx=inside?int(u*720):0;
            int sy=inside?int(v*height):0;
            full[i]=inside?ids[sy*720+sx]:0;
            mask[i]=hidden?0:full[i];
            double a=u*720-.5;
            double b=v*height-.5;
            if (!(a>=0 && a<719)) a=a>=719?718.999:0;
            if (!(b>=0 && b<height-1)) b=b>=height-1?height-1.001:0;
            int l=int(a);
            int t=int(b);
            double fx=a-l;
            double fy=b-t;
            double hot=(u-.69)*(u-.69)*49+(v-.34)*(v-.34)*4;
            int dirt=((x*73+y*101+seed%991)*(x*11+y*13+5))%997;
            for (int c=0;c<3;++c) {
                int bx=int(X+(c-1)*lens*dx*.12);
                int by=int(Y);
                bx=bx<0?0:(bx>511?511:bx);
                by=by<0?0:(by>383?383:by);
                double val=bg[4*(by*512+bx)+c]*(1-.82*darkness);
                if (inside) {
                    int p=4*(t*720+l)+c;
                    val=(face[p]*(1-fx)+face[p+4]*fx)*(1-fy)
                       +(face[p+2880]*(1-fx)+face[p+2884]*fx)*fy;
                    val=val*(1-.6*darkness+boost*darkness)+glare*340/(1+hot*hot);
                    if (dirt<dust*50) val=val*.55+25;
                    if (hidden) val=39+c*4+dirt*.017;
                }
                val=val*(1-.13*r2);
                out[4*i+c]=int(val<0?0:(val>255?255:val+.5));
            }
            out[i*4+3]=255;
        }
    }
}

extern "C" void motion(const unsigned char* src, unsigned char* dst, int length, double slope) {
    for (int y=0;y<384;++y) {
        for (int x=0;x<512;++x) {
            for (int c=0;c<3;++c) {
                int sum=0;
                for (int j=-length;j<=length;++j) {
                    int xx=x+j;
                    int yy=y+int(j*slope);
                    xx=xx<0?0:(xx>511?511:xx);
                    yy=yy<0?0:(yy>383?383:yy);
                    sum+=src[4*(yy*512+xx)+c];
                }
                dst[4*(y*512+x)+c]=int(sum/(2.0*length+1));
            }
            dst[4*(y*512+x)+3]=255;
        }
    }
}
