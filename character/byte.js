import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
const W=1800,H=760;
const r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(W,H);document.body.style.margin=0;document.body.appendChild(r.domElement);
const env=new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(),.04).texture;
function squircle(){const g=new THREE.SphereGeometry(1,96,72),p=g.attributes.position,v=new THREE.Vector3();
 const f=(a,e)=>Math.sign(a)*Math.pow(Math.abs(a),e);
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const x=f(v.x,.68),y=f(v.y,.72),z=f(v.z,.72);p.setXYZ(i,x*1.12,y*.98,z*.95)}
 g.computeVertexNormals();return g}
function byte(m){const G=new THREE.Group(),add=(g,mat,x,y,z)=>{const o=new THREE.Mesh(g,mat);o.position.set(x,y,z);G.add(o);return o};
 add(squircle(),m,0,0,0);
 const visor=new THREE.MeshPhysicalMaterial({color:0x02100a,roughness:.08,clearcoat:1,envMap:env,envMapIntensity:.7});
 add(new RoundedBoxGeometry(1.62,.74,.34,8,.17),visor,0,.04,.84);
 const eye=new THREE.MeshBasicMaterial({color:0x7dffa9});
 for(const s of[-1,1]){const e=add(new THREE.CapsuleGeometry(.095,.14,8,20),eye,s*.34,.06,1.02);e.scale.z=.35}
 const c=new THREE.CatmullRomCurve3([new THREE.Vector3(0,.9,0),new THREE.Vector3(.03,1.2,0),new THREE.Vector3(.2,1.42,0)]);
 add(new THREE.TubeGeometry(c,30,.045,12),m,0,0,0);
 add(new THREE.SphereGeometry(.15,32,24),m,.22,1.46,0);
 for(const s of[-1,1]){const h=add(new THREE.CapsuleGeometry(.17,.2,12,28),m,s*1.42,-.55,.15);h.rotation.z=s*.45}
 return G}
const P=(o)=>new THREE.MeshPhysicalMaterial({envMap:env,...o});
const views=[[P({color:0x50c878,roughness:.52,envMapIntensity:.35}),'#013220',-.42],
 [P({color:0xd1f2eb,metalness:.85,roughness:.07,iridescence:1,iridescenceIOR:1.6,clearcoat:1,envMapIntensity:1.15}),'#D1F2EB',-.12],
 [P({color:0x0b0a0e,roughness:.5,envMapIntensity:.12}),'#010805',.38]];
r.setScissorTest(true);
views.forEach(([m,bg,yaw],i)=>{const s=new THREE.Scene();s.background=new THREE.Color(bg);
 const b=byte(m);b.rotation.y=yaw;s.add(b);
 s.add(new THREE.HemisphereLight(0xffffff,0x012016,i==2?.15:.7));
 const k=new THREE.DirectionalLight(0xffffff,i==2?.3:1.5);k.position.set(3,2,3);s.add(k);
 const rim=new THREE.DirectionalLight(i==2?0xaaaaaa:0xd1f2eb,i==2?5:3);rim.position.set(4,2,-3);s.add(rim);
 const cam=new THREE.PerspectiveCamera(28,(W/3)/H,.1,50);cam.position.set(0,.55,8.8);cam.lookAt(0,.12,0);
 r.setViewport(i*W/3,0,W/3,H);r.setScissor(i*W/3,0,W/3,H);r.render(s,cam)});
document.title='done';
