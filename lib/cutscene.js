export function createDirector(api) {
  let run = null, serial = 0;
  const jobs = new Set(), followers = new Map();
  const waitFor = (step) => new Promise((resolve,reject)=>jobs.add({step,resolve,reject,id:serial}));
  const pause = (seconds=0) => waitFor(dt => (seconds -= dt) <= 0);
  const move = (actor, point, timeout = 9) => waitFor(dt => api.move(actor,point,dt) || (timeout-=dt)<=0);
  const handlers = {
    moveTo:({actor,to,timeout})=>move(actor,to,timeout),
    faceTo:({actor,target,angle})=>api.face(actor,target,angle),
    enterBuilding:({to})=>api.go(to), exitBuilding:({to})=>api.go(to),
    emote:({actor,icon,time})=>api.emote(actor,icon,time),
    actorState:({actor,state})=>api.pose?.(actor,state),
    wait:({time})=>pause(time),
    dialogue:({pages})=>api.dialogue(pages), monologue:({text})=>api.dialogue([{who:'hero',text}]),
    cameraFocus:({target})=>api.camera(target), cameraMove:({target})=>api.camera(target),
    cameraZoom:({zoom})=>api.zoom(zoom), cameraReset:()=>api.camera(null),
    fadeIn:({time=.42})=>{api.fade(false,time);return pause(time);},
    fadeOut:({time=.42})=>{api.fade(true,time);return pause(time);},
    playSound:({name})=>api.sound(name),
    follow:({actor,target})=>followers.set(actor,target),
    stopFollow:({actor})=>followers.delete(actor),
    spawnActor:({actor,at})=>api.spawn(actor,at), removeActor:({actor})=>api.remove(actor),
    giveItem:({id,n,key})=>api.give(id,n,key), takeItem:({id,n,key})=>api.take(id,n,key),
    choice:({pages})=>api.dialogue(pages),
    lockControl:()=>api.lock(true), unlockControl:()=>api.lock(false),
    startQuest:({id,state})=>api.quest(id,state||'battle'), completeQuest:({id})=>api.quest(id,'done'),
    changeAffection:({actor,points,key})=>api.affection(actor,points,key),
    setFlag:({id,value})=>api.flag(id,value),
    parallel:({steps},id)=>Promise.all(steps.map(step=>exec([step],id))),
    condition:({when,yes,no},id)=>exec(when()?yes:no,id),
  };
  async function exec(steps=[],id) {
    for (const step of steps) {
      if (id!==serial) return;
      const fn=handlers[step.op];
      if(!fn)throw Error('Unknown scene command: '+step.op);
      await fn(step,id);
    }
  }
  function stop() {
    serial++;
    for(const job of jobs) job.resolve();
    jobs.clear();followers.clear();run=null;
    api.reset();
  }
  return {
    get active(){return Boolean(run);},
    run(steps,done){
      if(run)return false;
      const id=++serial;
      api.lock(true);
      run=exec(steps,id).catch(error=>{console.error(error);}).finally(()=>{
        if(id!==serial)return;
        stop();done?.();
      });
      return true;
    },
    stop,
    tick(dt){
      for(const [actor,target] of followers){
        try{api.follow(actor,target,dt);}
        catch(error){console.error(error);followers.delete(actor);}
      }
      for(const job of [...jobs]){
        try {
          if(job.id!==serial||job.step(dt)){jobs.delete(job);job.resolve();}
        } catch(error) {
          jobs.delete(job);job.reject(error);
        }
      }
    },
  };
}
