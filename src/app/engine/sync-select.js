function syncBalloon(b){if(!b.body||!b.visual)return;const p=b.body.translation(),q=b.body.rotation();b.visual.position.set(p.x,p.y,p.z);b.visual.quaternion.set(q.x,q.y,q.z,q.w)}
function syncBody(){for(const w of weights)if(w.body&&w.visual){const p=w.body.translation();w.visual.position.set(p.x,p.y,p.z)}
 for(const f of fountains)for(const j of Object.values(f.junctions))if(j.body&&j.mesh)j.mesh.position.copy(vec(j.body.translation()));
 for(const b of balloons)syncBalloon(b)
}
function selectWeight(id){const f=fountains.find(f=>f.weight.id===id);if(!f)return;selectedFountainId=f.id;selectedId=f.balloons[0]?.id||null;bus.emit('change')}
function selectBalloon(id){const b=balloons.find(x=>x.id===id);if(!b)return;selectedId=id;selectedFountainId=b.fountainId;bus.emit('change')}