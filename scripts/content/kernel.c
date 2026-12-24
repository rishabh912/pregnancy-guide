// Matrix multiply used by embed.js. Build: tools/build_kernel.sh
#include <wasm_simd128.h>
extern unsigned char __heap_base;
__attribute__((export_name("heap"))) unsigned heap(void){return ((unsigned)&__heap_base+15)&~15u;}
static float sum(v128_t v){return wasm_f32x4_extract_lane(v,0)+wasm_f32x4_extract_lane(v,1)+wasm_f32x4_extract_lane(v,2)+wasm_f32x4_extract_lane(v,3);}
#define MA(s,a,b) s=wasm_f32x4_add(s,wasm_f32x4_mul(a,b))
__attribute__((export_name("linear"))) void linear(const float*x,int L,const float*W,const float*B,int inn,int out,float*y){
  for(int o=0;o<out;o++){const float*w=W+o*inn;int t=0;
    for(;t+4<=L;t+=4){const float*p=x+t*inn,*q=p+inn,*r=q+inn,*s=r+inn;v128_t a=wasm_f32x4_splat(0),b=a,c=a,d=a,a2=a,b2=a,c2=a,d2=a;
      for(int i=0;i<inn;i+=8){v128_t v=wasm_v128_load(w+i),u=wasm_v128_load(w+i+4);
        MA(a,wasm_v128_load(p+i),v);MA(b,wasm_v128_load(q+i),v);MA(c,wasm_v128_load(r+i),v);MA(d,wasm_v128_load(s+i),v);
        MA(a2,wasm_v128_load(p+i+4),u);MA(b2,wasm_v128_load(q+i+4),u);MA(c2,wasm_v128_load(r+i+4),u);MA(d2,wasm_v128_load(s+i+4),u);}
      y[t*out+o]=sum(wasm_f32x4_add(a,a2))+B[o];y[(t+1)*out+o]=sum(wasm_f32x4_add(b,b2))+B[o];y[(t+2)*out+o]=sum(wasm_f32x4_add(c,c2))+B[o];y[(t+3)*out+o]=sum(wasm_f32x4_add(d,d2))+B[o];}
    for(;t<L;t++){const float*p=x+t*inn;v128_t a=wasm_f32x4_splat(0);for(int i=0;i<inn;i+=4)MA(a,wasm_v128_load(p+i),wasm_v128_load(w+i));y[t*out+o]=sum(a)+B[o];}}}
