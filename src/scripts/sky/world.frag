#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform sampler2D noiseMap;
uniform sampler2D belts;
uniform int world;
uniform vec2 framing; // image width and height in radii
uniform float inclination, roll, spin, time, px;

float grain(vec2 v) { return texture(noiseMap,(v+.5)/512.).r*2.-1.; }
float band(float x) { return grain(vec2(x,16.)); }
float storm(vec2 p) {
  mat2 turn=mat2(1.612,-1.24,1.24,1.612);
  vec2 q=turn*p+17.5, r=turn*q+31.2;
  return .53*grain(p)+.27*grain(q)+.145*grain(r)+.08*grain(turn*r-3.);
}
float bell(float d){return exp(-d*d);}
float stripe(float t,float m,float w){return bell((t-m)/w);}
vec2 ring(float r) {
  return texture(belts,vec2(clamp((r-1.16)/1.2,0.,1.),.5)).rg;
}

// Tangent-space weather with periodic longitude and latitude-dependent drift.
vec3 weather(float h, float lon) {
  float a=lon-spin-.048*sin(h*16.)*sin(time*.47);
  vec2 circle=vec2(cos(a),sin(a));
  float wisps=storm(circle*6.2+vec2(1.,h*69.));
  float eddies=storm(circle*3.7+vec2(8.*sin(h*19.),h*27.+5.2*wisps));
  float bands=band(h*130.);
  if(world==0) {
    float t=h+.013*wisps+.005*eddies;
    float value=.103*band(t*17.)+.044*band(t*84.)+.025*band(t*260.)+.021*band(t*448.)+.074*wisps+.04*eddies;
    float ochre=.78*stripe(t,.365,.089)+.48*stripe(t,.567,.035)+.27*stripe(t,.74,.04)+.6*stripe(t,-.35,.085);
    vec3 base=mix(vec3(1.,.851,.633),vec3(.88,.514,.245),ochre);
    base=mix(base,vec3(.68,.69,.634),.83*smoothstep(.64,.91,t));
    base=mix(base,vec3(.28,.51,.65),.9*smoothstep(.86,.99,t));
    return base*(1.+value+.15*stripe(t,.23,.075)+.09*stripe(t,.635,.022));
  }
  if(world==1) {
    vec2 eye=vec2(2.*sin((a+.46)*.5),(h+.32)*1.87);
    float r=length(eye);
    float t=h+.025*wisps+.058*eddies-.067*stripe(r,.20,.10)*sign(eye.y);
    float belt=.84*stripe(t,.295,.086)+.87*stripe(t,-.19,.093)+.37*stripe(t,.55,.036)+.36*stripe(t,-.463,.03)+.42*smoothstep(.56,.82,abs(t));
    vec3 base=mix(vec3(.98,.914,.78),vec3(.59,.24,.115),clamp(belt+.1*wisps+.17*eddies+.1*band(t*30.),0.,1.));
    base=mix(base,vec3(.85,.298,.075),.9*(1.-smoothstep(.12,.21,r+.026*eddies)));
    return base*(1.+.095*band(t*67.)+.1*wisps+.21*eddies-.14*smoothstep(.6,1.,abs(h))+.11*stripe(r,.24,.045));
  }
  float t=h+.023*wisps+.008*eddies;
  vec3 base=mix(vec3(.22,.683,1.),vec3(.164,.289,.916),clamp(.28+.58*t+.18*band(t*15.),0.,1.));
  base=mix(base,vec3(.06,.1,.462),.85*bell(length(vec2(8.*sin((a+.45)*.5),(t+.32)*11.))));
  base=mix(base,vec3(.91,.978,1.),clamp((stripe(t,-.48,.02)+stripe(t,.11,.015)+stripe(t,.57,.028))*(.6+eddies+.5*wisps),0.,1.));
  return base*(1.+.055*band(t*49.)+.044*bands+.082*wisps+.04*eddies);
}

void main() {
  vec2 v=uv*framing;
  float cr=cos(roll),sr=sin(roll);
  mat2 turn=mat2(cr,sr,-sr,cr);
  vec2 p=turn*v;
  float b=inclination, c=sqrt(1.-b*b);
  float f=world==0?.918:(world==1?.938:.983);
  vec2 disc=p/vec2(1.,f);
  float d=length(disc);
  float r=length(vec2(p.x,p.y/b));
  bool rings=(world==0 && r>1.16 && r<2.36);
  vec2 source=normalize(vec2(-.956,-.34+.115*sin(.32*time)));
  float zLight=(world==0?.155:world==1?.365:.09)+.135*sin(time*.418);
  vec3 light=vec3(turn*source*sqrt(1.-zLight*zLight),zLight);
  float face=dot(p,light.xy);
  float day=clamp(face+.22,0.,1.);
  float fall=max(0.,d-1.);
  vec3 warm=world==2?vec3(.46,.82,1.):vec3(1.,.716,.388);
  vec3 cold=vec3(.223,.56,1.);
  float halo=.48*exp(-fall*92.)+.21*exp(-fall*12.)+.105*exp(-fall*3.5);
  vec3 tint=mix(cold,warm,smoothstep(-.02,.35,face));
  vec4 result=vec4(tint,halo*(.33+.67*day));
  if(d<1.+px){
    float z=sqrt(max(0.,1.-d*d));
    float h=clamp(-disc.y*c+z*b,-1.,1.);
    float lon=atan(p.x,z*c+disc.y*b);
    vec3 n=normalize(vec3(disc.x,disc.y/f,z));
    float diffuse=dot(n,light);
    float lum=.88*pow(max(0.,diffuse*.97+.045),.58)+.12*smoothstep(-.26,.25,diffuse);
    if(world==0 && h<0.){
      float gap=-h/max(.08,-light.y*c+light.z*b);
      float shadowR=length(vec2(p.x+gap*light.x,(z+gap*light.z)/c));
      lum*=1.-.92*ring(shadowR).x;
    }
    vec3 gas=weather(h,lon);
    float rim=pow(1.-z,2.8);
    vec3 surface=gas*lum+vec3(.018,.033,.074)+gas*vec3(.08,.11,.16)*((1.-lum)*(.3+.7*z));
    surface+=rim*(vec3(1.,.97,.89)*day*1.26+cold*(.24-.18*day));
    result=mix(result,vec4(surface,1.),1.-smoothstep(1.-px,1.+px,d));
  }
  if(rings && (p.y>0. || d>1.-px)){
    // Sample across the footprint to keep the narrow gaps stable as the plane turns.
    float dist=px*min(3.4, .46/b);
    vec2 strata=(ring(r-dist*.42)+ring(r)+ring(r+dist*.42))/3.;
    float along=face+p.y*c/b*zLight;
    float lighted=along<0.?smoothstep(.94,1.015,sqrt(max(0.,r*r-along*along))):1.;
    float azimuth=atan(p.y/b,p.x);
    float scatter=.075*sin(azimuth*3.-time*1.32+r*18.);
    vec3 dust=mix(vec3(.57,.715,.99),vec3(1.,.884,.735),smoothstep(1.21,1.62,r));
    dust=dust*strata.y*(.97+scatter+.105*day)*(.105+.895*lighted)+vec3(.012,.022,.044);
    dust+=vec3(.65,.87,1.)*stripe(r,2.315,.011);
    float a=strata.x*(p.y>0.?1.:smoothstep(1.-px,1.+px,d));
    float combined=a+result.a*(1.-a);
    result=vec4(mix(result.rgb,dust,a/max(.001,combined)),combined);
  }
  // A compact sun on the illuminated limb and a horizontal diffraction streak.
  vec2 spec=source/length((turn*source)/vec2(1.,f));
  vec2 offset=v-spec;
  float flare=.74+.24*sin(time*1.15);
  float bloom=flare*(.96*exp(-length(offset)*11.)+.27*exp(-length(offset)*3.8)+.58*exp(-abs(offset.y)*142.-abs(offset.x)*2.4));
  color=vec4(min(vec3(1.),result.rgb*result.a+mix(warm,vec3(1.),.34)*bloom),result.a);
}
