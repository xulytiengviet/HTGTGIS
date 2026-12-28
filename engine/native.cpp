// Raw frame bridge used by the offline CLI. C++17, little-endian doubles.
#include <cstdio>
#include <cmath>
#include <vector>
#ifdef _WIN32
#include <io.h>
#include <fcntl.h>
#endif
#include "raster.cpp"
using Bytes = std::vector<unsigned char>;
bool read_input(Bytes& buf) {return std::fread(buf.data(),1,buf.size(),stdin)==buf.size();}
bool write_output(const Bytes& buf) {return std::fwrite(buf.data(),1,buf.size(),stdout)==buf.size();}
int main(){
#ifdef _WIN32
    _setmode(_fileno(stdin), _O_BINARY);
    _setmode(_fileno(stdout), _O_BINARY);
#endif
    double a[20];
    if(std::fread(a,sizeof(double),20,stdin)!=20) return 2;
    for(double v:a) if(!std::isfinite(v))return 3;
    if((a[9]!=158&&a[9]!=420)||a[17]<0||a[17]>4294967295.0||a[18]<0||a[18]>10)return 4;
    for(int j=10;j<=16;j++) if(a[j]<0||a[j]>2)return 5;
    if(std::abs(a[19])>1)return 6;
    const int h=int(a[9]),n=512*384;
    Bytes bg(4*n),face(4*720*h),ids(720*h),out(4*n),full(n),mask(n),cover(n),blur(4*n);
    if(!read_input(bg)||!read_input(face)||!read_input(ids))return 7;
    raster(bg.data(),face.data(),ids.data(),out.data(),full.data(),mask.data(),cover.data(),
           a,h,a[10],a[11],a[12],a[13],a[14],a[15],a[16],int(std::fmod(a[17],991)));
    if(a[18]>0)motion(out.data(),blur.data(),int(a[18]),a[19]);
    return write_output(a[18]>0?blur:out)&&write_output(full)&&write_output(mask)&&write_output(cover)?0:8;
}
