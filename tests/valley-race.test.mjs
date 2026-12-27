import assert from 'node:assert/strict';
import {newCompetition,advanceCompetition,raceRank,RACE_LENGTH} from '../valley-race.js';
import {buildWorld,POND,TRACK} from '../valley-art.js';
import {RIDING} from '../valley-farm.js';
import {makeCollision,routeTo} from '../valley-physics.js';
for(const speed of [55,72,100,122]){let s=newCompetition();for(let i=0;i<1000&&!s.finish;i++){advanceCompetition(s,.05,speed);assert(raceRank(s)>=1&&raceRank(s)<=4)}assert(s.finish>0);assert.equal(s.distance,RACE_LENGTH);if(speed===122)assert.equal(raceRank(s),1);if(speed===55)assert.equal(raceRank(s),4);const snapshot=JSON.stringify(s);advanceCompetition(s,.1,speed);assert.equal(JSON.stringify(s),snapshot)}
const c=makeCollision(buildWorld().colliders,POND);assert(!c.blocked(TRACK.x,TRACK.z));assert(routeTo({x:0,z:3},TRACK,c.blocked).length);assert(!c.blocked(RIDING.tx,RIDING.tz));assert(routeTo({x:5,z:27.5},{x:RIDING.tx,z:RIDING.tz},c.blocked).length);
console.log('PASS: race completion, real opponent ranking, all skill levels, track and horse paddock access.');
