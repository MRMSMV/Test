function animate(now){frameReq=requestAnimationFrame(animate);if(!ready)return;
 const delta=lastFrame?Math.min((now-lastFrame)/1000,.07):DT;lastFrame=now;
 if(!paused&&!testing){accumulator+=delta;let count=0;while(accumulator>=DT&&count<5){step();accumulator-=DT;count++}if(count===5)accumulator=0}
 syncBody();for(const b of balloons)drawRibbon(b);for(const seg of segments)drawRibbon(seg);if(now-lastMetrics>180){lastMetrics=now;bus.emit('metricsTick')}updateFoilReflections(now);renderer.render(scene,camera);
}