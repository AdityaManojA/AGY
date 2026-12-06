# FIX F11: flock time base and road start (low)

```
<read_first>
D:\Projects\AGY\stickman-engine\src\sets\outback.js lines 940-1000
D:\Projects\AGY\stickman-engine\src\sets\flock.js lines 340-500
</read_first>
<faults>
1. outback.update passes the global frame to flock.update, but flock.js compares frame/30 with shot-relative anim t. In late shots (s36 at frame 1701) every running bird is already clamped at the road end before the shot starts, so the shot shows no emus.
2. For road* areas, b.roadOffset always starts at rand()*18 (road u 0.02 to 0.184) whatever the area, so "road.bend" starts at the road's beginning, not at the bend.
</faults>
<task>
1. Pass the shot-relative frame to the flock, the same way truck.userData.setShotOffset is driven (lines 967-968).
2. Make the start offset depend on the area: road.start keeps today's range; road.bend starts the birds spread over the 20 m of road before the bend's u, so they reach and pass the bend during a 2.5 s shot at run speed.
Change nothing else. Do not run any command.
</task>
<output_contract>STATUS: done | blocked
CHANGES: file:line ranges</output_contract>
```
