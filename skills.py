#!/usr/bin/env python3
"""Source of truth for the football skills map.
One line per skill:  id | label | group | type | priority | prerequisites | description | example | coach check
priority: 1 = core match-defining, 2 = important, blank = specialist/supporting.
prerequisites: comma-separated ids that must be reasonably secure FIRST (hard gates only).
Run:  python3 skills.py   -> writes nodes.csv + edges.csv, then run build_all.py."""
import csv

SKILLS = r"""
# ---------- Laws of the game ----------
lw_rules|Basic laws of the game|Laws|law|2||Ball in/out of play, goals, restarts and the roles of referee and assistants.|Knowing a throw-in is awarded against the team that touched it last.|Player can name the restart for 5 different stoppages.
lw_fouls|Fouls & fair challenges|Laws|law|2|lw_rules|What makes a challenge careless, reckless or excessive force, and handball basics.|Playing the ball first vs. going through the player.|Player can explain why 3 video clips are or aren't fouls.
lw_offside|Offside law|Laws|law|2|lw_rules|A player is offside if involved in play while nearer the goal line than ball and second-last defender when passed to.|Level with the last defender = onside.|Player correctly calls 8/10 offside freeze-frames.
# ---------- Movement / athletic foundations ----------
mv_balance|Balance & body control|Movement|skill|1|mv_abc|Staying stable on one leg and while moving, the base of every technique.|Standing on one foot while the other strikes a ball.|Hold single-leg balance 20 s each side, eyes open.
mv_coord|Foot-eye coordination|Movement|skill|2|mv_balance|Timing foot movements to a moving object.|Tapping a rolling ball with alternate feet.|Taps a rolling ball 10 times without missing.
mv_run|Running technique|Movement|skill|2|mv_abc|Efficient arm drive, posture and foot strike.|Running tall on the balls of the feet.|Smooth 20 m run with relaxed shoulders.
mv_accel|Acceleration|Movement|skill|1|mv_run|Reaching top speed quickly over the first 5–10 m.|Exploding past a defender after a touch.|Timed 10 m sprint improves over a block.
mv_agility|Agility & change of direction|Movement|skill|1|mv_balance,mv_run,mv_tag|Decelerating, planting and re-accelerating in a new direction.|Cutting sharply at a cone without slipping.|Completes a 5-10-5 shuttle under target time.
mv_jump|Jumping & landing|Movement|skill|2|mv_balance|One- and two-footed take-off and safe landing.|Leaping from a run to meet a high ball.|Lands softly, knees over toes, 5/5 jumps.
mv_strength|Core & body strength|Movement|skill|2||Trunk and leg strength to hold position in contact.|Staying upright when nudged in a duel.|Holds a 45 s plank; stays balanced when pushed.
mv_endurance|Aerobic endurance|Movement|skill|2|mv_run|Sustaining effort across a full match.|Still pressing in the final 10 minutes.|Hits age-appropriate beep/yo-yo test level.
mv_rsa|Repeated sprint ability|Movement|skill|2|mv_accel,mv_endurance|Recovering fast enough to sprint again and again.|Six recovery runs in a high-press spell.|6 x 30 m sprints with < 10% drop-off.
# ---------- Ball mastery ----------
bm_surfaces|Foot surfaces|Ball mastery|concept|1|mv_balance,bm_feel|Inside, outside, sole, laces and heel each move the ball differently.|Choosing the sole to stop, the laces to drive.|Names and demonstrates all 5 surfaces.
bm_toetaps|Toe taps & sole rolls|Ball mastery|subskill|2|bm_surfaces,mv_balance|Light alternating sole contacts to keep the ball under control.|Rolling the ball across the body with the sole.|30 clean toe taps in 20 s.
bm_insideout|Inside–outside touches|Ball mastery|subskill|2|bm_toetaps|Moving the ball side to side with inside then outside of one foot.|Shifting the ball past a defender's foot.|20 touches each foot without losing the ball.
bm_pullback|Pull-back (drag-back)|Ball mastery|subskill|2|bm_toetaps|Dragging the ball back with the sole to stop or reverse.|Stopping dead as a defender over-commits.|Pull-back and go in 3 directions cleanly.
bm_juggle_feet|Juggling – feet|Ball mastery|skill||bm_surfaces,mv_coord|Keeping the ball up with the laces, building touch and timing.|10 kick-ups alternating feet.|Age-target juggles (e.g. 20+) without dropping.
bm_juggle_body|Juggling – thigh & head|Ball mastery|skill||bm_juggle_feet|Mixing thigh and head into juggling for full-body touch.|Foot–thigh–head–foot sequence.|Completes the sequence 3 times in a row.
bm_weakfoot|Two-footedness|Ball mastery|skill|1|bm_surfaces|Being comfortable using the weaker foot for basic actions.|Dribbling a slalom with the left foot only.|Weak-foot slalom within 20% of strong foot.
bm_turn_inside|Inside hook turn|Ball mastery|subskill|2|bm_insideout,mv_agility|Hooking the ball back with the inside of the foot to turn 180°.|Turning away from a closing defender.|Turns at a cone and exits at pace, both feet.
bm_turn_outside|Outside hook turn|Ball mastery|subskill|2|bm_insideout,mv_agility|Turning with the outside of the foot, keeping body between ball and opponent.|Turning toward the touchline under pressure.|Clean turn both directions at jogging pace.
bm_turn_cruyff|Cruyff turn|Ball mastery|subskill||bm_turn_inside,bm_pullback|Faking a pass/cross, then dragging the ball behind the standing leg.|Wide player fakes a cross and cuts back inside.|Performs it at speed beside a passive defender.
bm_turn_stepover|Step-over turn|Ball mastery|subskill||bm_turn_outside|Stepping over the ball and turning with the other foot's outside.|Escaping a defender who is tight behind.|Executes both sides without breaking stride.
# ---------- Dribbling ----------
dr_close|Close-control dribbling|Dribbling|skill|1|bm_toetaps,bm_insideout,mv_run|Moving with frequent small touches, ball always within reach.|Weaving through a crowded area.|Cone slalom with no cones touched.
dr_speed|Running with the ball|Dribbling|skill|1|dr_close,mv_accel|Fewer, longer touches to cover space at speed.|Carrying 30 m into open space on a counter.|30 m with ball within 1 s of 30 m without.
dr_headup|Dribbling with head up|Dribbling|skill|1|dr_close,aw_scan|Controlling by feel so the eyes can read the field.|Calling out coach's raised fingers while dribbling.|Reads 4/5 visual signals mid-dribble.
dr_pace|Change of pace|Dribbling|skill|1|dr_speed|Slowing to lure a defender, then exploding past.|Lull a full-back then accelerate down the line.|Beats a passive defender with pace change alone.
dr_direction|Change of direction with ball|Dribbling|skill|1|dr_close,mv_agility|Cutting sharply with the ball to unbalance a defender.|Cutting inside onto the stronger foot.|Box drill: 4 sharp cuts without losing the ball.
dr_feint|Body feint / shoulder drop|Dribbling|skill|2|dr_direction|Selling a fake with the body before going the other way.|Dropping the left shoulder, going right.|Defender commits the wrong way in 3/5 reps.
dr_stepover|Step-over (dribbling move)|Dribbling|subskill||dr_feint,bm_turn_stepover|Circling a foot over the ball to fake direction.|Winger step-over before going outside.|Fluent at speed, both feet.
dr_scissors|Scissors|Dribbling|subskill||dr_stepover|Inside-to-outside step around the ball to fake direction.|Double scissors to freeze a defender.|Completes it then accelerates away.
dr_elastico|Elastico (flip-flap)|Dribbling|subskill||dr_feint,bm_insideout|Outside then quick inside touch with the same foot.|Snapping past a defender who lunges.|Performs it at walking pace past a cone, then jogging.
dr_croqueta|La croqueta|Dribbling|subskill||dr_feint,bm_weakfoot|Quick foot-to-foot shift across the body past a lunge.|Gliding past a tackle in midfield.|Sidesteps a lunging pad 4/5 times.
dr_1v1|Beating a defender 1v1|Dribbling|skill|1|dr_direction,mv_accel|Combining feints and pace changes to get past a defender.|Winger isolates the full-back and goes past.|Wins > 40% of live 1v1s to an end line.
dr_shield|Shielding the ball|Dribbling|skill|1|dr_close,mv_strength|Using the body as a barrier between opponent and ball.|Holding the ball near the corner flag to waste time.|Keeps ball 10 s inside a grid vs. active defender.
dr_escape|Dribbling out of pressure|Dribbling|skill|2|dr_shield,bm_turn_inside,bm_turn_outside,dr_headup|Turning and carrying away from tight pressure into space.|Midfielder spins out of a two-player press.|Escapes a 2v1 squeeze 3/5 times.
dr_carry_lines|Carrying through lines|Dribbling|skill|2|dr_speed,dr_headup,tm_lines|Driving with the ball through gaps between opposition lines.|Centre-back steps into midfield with the ball.|Carries past a line then releases a pass.
# ---------- Receiving / first touch ----------
rc_inside|Receiving with inside of foot|Receiving|skill|1|bm_surfaces,mv_balance|Stopping a rolling ball with the inside of the foot.|Controlling a teammate's ground pass.|10/10 clean stops from 10 m passes.
rc_sole|Receiving with the sole|Receiving|subskill|2|bm_toetaps|Trapping the ball dead under the sole.|Futsal-style stop in tight areas.|Stops 8/10 driven passes dead.
rc_cushion|Cushioned touch|Receiving|skill|1|rc_inside|Withdrawing the foot on contact to kill pace.|Taking the sting out of a hard pass.|Ball stays within 1 m on 8/10 firm passes.
rc_directional|Directional first touch|Receiving|skill|1|rc_cushion,dr_close|First touch that moves the ball where the next action needs it.|Touching away from a defender into space.|First touch through a cone gate 8/10.
rc_halfturn|Receiving on the half-turn|Receiving|skill|1|rc_directional,aw_scan,rc_farfoot|Open body shape so you can see forward and receive across the body.|Central midfielder receives and plays forward in one movement.|Receives on back foot and faces forward in ≤ 2 touches.
rc_thigh|Thigh control|Receiving|subskill|2|bm_juggle_body,rc_cushion|Cushioning a dropping ball with the thigh.|Controlling a lofted pass at waist height.|7/10 thigh controls land within reach.
rc_chest|Chest control|Receiving|subskill|2|rc_thigh,aw_flight|Leaning back and cushioning a high ball with the chest.|Striker chests down a long ball.|7/10 chest controls land at the feet.
rc_aerial_foot|Instep control of dropping ball|Receiving|subskill|2|bm_juggle_feet,rc_cushion,aw_flight|Killing a ball from the air with the laces or inside.|Bringing down a 40 m switch.|6/10 aerial balls controlled with one touch.
rc_pressure|Receiving under pressure|Receiving|skill|1|rc_halfturn,dr_shield|Protecting and controlling the ball with a defender tight.|Receiving with a defender on your back.|Keeps possession 4/5 times vs. active pressure.
rc_holdup|Hold-up play (back to goal)|Receiving|skill|2|rc_pressure,rc_chest|Securing long balls with back to goal so teammates can join.|Target striker holds off a centre-back.|Holds ball 3+ s and lays off 3/5 times.
rc_layoff|Lay-off / set pass|Receiving|subskill|2|rc_cushion,ps_inside|Playing a first-time cushioned pass back to a supporting player.|Striker sets the ball for an arriving midfielder.|8/10 lay-offs land in the runner's stride.
# ---------- Passing ----------
ps_inside|Short pass – inside of foot|Passing|skill|1|bm_surfaces,mv_balance|Side-foot pass with locked ankle and standing foot beside the ball.|10 m pass to a teammate's feet.|8/10 passes through a 1 m gate at 10 m.
ps_accuracy|Passing accuracy|Passing|skill|1|ps_inside|Consistently hitting a target foot.|Passing to the teammate's far foot.|8/10 to a marked foot at 15 m.
ps_weight|Pass weight|Passing|skill|1|ps_accuracy|Pace that the receiver can control and use.|Softer to feet, firmer into space.|Receiver needs no adjustment on 8/10.
ps_weakfoot|Weak-foot passing|Passing|skill|1|ps_inside,bm_weakfoot|Passing reliably with the weaker foot.|Left-foot pass to a left-side teammate.|6/10 weak-foot passes through gate.
ps_onetouch|One-touch passing|Passing|skill|1|ps_weight,rc_cushion|Redirecting a moving ball first time.|Quick combinations in a rondo.|20 one-touch passes in pairs without error.
ps_wall|Wall pass (give-and-go)|Passing|skill|2|ps_onetouch|Pass, run, and receive the first-time return behind a defender.|1-2 around a defender at the edge of the box.|Completes 1-2 past a passive defender 4/5.
ps_driven|Driven pass (laces)|Passing|skill|2|ps_accuracy,bm_surfaces|Low, hard pass struck with the laces over the ball.|Driving a ball into a striker's feet 30 m away.|Ball stays below knee height to 25 m, 6/10.
ps_lofted|Lofted pass|Passing|skill|2|ps_accuracy,bm_surfaces|Striking under the ball to lift it over opponents.|Clipping a ball over a midfield line.|Lands in a 5 m box at 30 m, 5/10.
ps_chip|Chip pass|Passing|subskill||ps_lofted|Stabbing under the ball for steep lift and backspin over short distances.|Chipping over a defender to a runner.|Clears a 1.5 m barrier at 10 m, 6/10.
ps_outside|Outside-of-foot pass|Passing|subskill||ps_inside,bm_insideout|Passing with the outside of the foot, often with curve.|Trivela pass bending around a defender.|6/10 outside-foot passes on target at 15 m.
ps_through|Through ball|Passing|skill|1|ps_weight,aw_read_runs|Pass into space behind defenders for a runner.|Slipping a striker in behind the back line.|Runner reaches 4/6 balls before keeper/defender.
ps_switch|Switching play|Passing|skill|2|ps_lofted,aw_scan|Long pass to move the ball quickly to the far side.|Diagonal to an isolated winger.|Reaches the far channel 5/10 in game.
ps_cross|Crossing|Passing|skill|1|ps_driven,dr_speed|Delivering the ball from wide into the box.|Whipped cross between keeper and defenders.|5/10 crosses land in the target zone.
ps_cutback|Cut-back|Passing|skill|2|ps_inside,dr_speed,aw_scan|Pulling the ball back from the byline to a runner.|Byline cut-back to the penalty spot.|Arrives in the runner's stride 6/10.
ps_disguise|Disguised / no-look pass|Passing|subskill||ps_weight,dr_feint|Hiding pass intention with body shape or eyes.|Looking right, passing left.|Defender moves the wrong way 3/5 reps.
ps_linebreak|Line-breaking pass|Passing|skill|1|ps_driven,ps_through,tm_lines|Pass that bypasses an opposition line to a player between lines.|Centre-back fizzes a pass into the No. 10.|Completes 3+ per game in match analysis.
ps_pressure|Passing under pressure|Passing|skill|1|ps_onetouch,rc_halfturn|Keeping accuracy when tightly pressed.|Escaping a press with a quick pass.|80% pass accuracy in a tight rondo.
# ---------- Shooting / finishing ----------
sh_placement|Placement shot (side-foot)|Shooting|skill|1|ps_inside|Side-footing the ball into a corner for accuracy over power.|Passing the ball into the bottom corner.|7/10 into corner targets from 12 m.
sh_instep|Instep drive (laces)|Shooting|skill|1|ps_driven,mv_balance|Powerful shot with laces, body over the ball to keep it low.|Driven shot from the edge of the box.|6/10 on target, below crossbar, from 18 m.
sh_firsttime|First-time finish|Shooting|skill|1|sh_placement,ps_onetouch|Shooting without a controlling touch.|Side-footing a cut-back first time.|5/10 goals from cut-backs vs. keeper.
sh_volley|Volley|Shooting|skill||sh_instep,rc_aerial_foot|Striking the ball before it bounces.|Volleying a dropping clearance.|5/10 volleys on target.
sh_halfvolley|Half-volley|Shooting|skill||sh_instep,aw_flight|Striking just as the ball rises off the ground.|Half-volley from a bouncing cross.|5/10 on target.
sh_curl|Curled finish|Shooting|skill|2|sh_placement,sh_instep|Bending the ball around the keeper into the far corner.|Cutting in and curling to the far post.|5/10 far-corner curls from the box edge.
sh_chip|Chip finish|Shooting|subskill||ps_chip,sh_placement|Lifting the ball over an advancing keeper.|Dinking over a rushing goalkeeper.|4/10 chips score vs. advancing keeper.
sh_weakfoot|Weak-foot finishing|Shooting|skill|1|sh_placement,bm_weakfoot|Finishing with the weaker foot.|Left-foot finish when the chance falls left.|5/10 on target, weak foot, 12 m.
sh_1v1|Finishing 1v1 vs keeper|Shooting|skill|1|sh_placement,dr_speed,aw_decision|Choosing to shoot early, round, or chip when through on goal.|Through on goal from halfway.|Scores 5/10 live breakaways.
sh_long|Long-range shooting|Shooting|skill|2|sh_instep,sh_curl|Scoring from 20 m+ with power and accuracy.|Strike from 25 m into the top corner.|4/10 on target from 25 m.
sh_header|Attacking header|Shooting|skill|2|hd_power,hd_jump,aw_flight|Heading towards goal, ideally downward.|Glancing header from a corner.|5/10 headers on target from crosses.
sh_penalty|Penalty kick|Shooting|skill|2|sh_placement,sh_instep|Consistent routine and placement from 11 m.|Picking a corner and committing.|8/10 penalties scored vs. keeper.
sh_freekick|Direct free kick|Shooting|skill||sh_curl,sh_long|Bending or driving a dead ball over/around a wall.|Curling over a 4-man wall.|3/10 on target over a mannequin wall.
# ---------- Heading ----------
hd_basic|Heading technique|Heading|skill|2|aw_flight,mv_balance|Forehead contact, eyes open, neck firm. Follow your national body's youth heading guidelines (limited/no heading for young players).|Heading a gently tossed ball back to a partner.|8/10 clean forehead contacts.
hd_jump|Jumping header|Heading|skill|2|hd_basic,mv_jump|Timing a jump to meet the ball at the highest point.|Rising to meet a goal kick.|Meets ball at peak of jump 6/10.
hd_power|Power & direction heading|Heading|skill|2|hd_basic|Using neck and trunk to direct the header with force.|Glancing a header into the far corner.|Heads to a chosen target 6/10.
hd_flick|Flick-on|Heading|subskill||hd_basic,aw_flight|Glancing the ball backwards to extend its path.|Near-post flick-on from a corner.|Ball continues in intended direction 5/10.
hd_defensive|Defensive header|Heading|skill|2|hd_jump,hd_power|Heading high, far and wide to clear danger.|Centre-back clearing a cross.|Clears 15 m+ out of the box 7/10.
hd_duel|Aerial duel|Heading|skill|2|hd_jump,mv_strength,lw_fouls|Winning headers under physical contest, legally.|Winning a 50-50 from a goal kick.|Wins > 50% of contested headers in practice.
# ---------- Defending ----------
df_stance|Defensive stance|Defending|skill|1|mv_balance,mv_agility|Side-on, knees bent, weight on balls of the feet.|Standing half-turned to the attacker.|Holds stance and moves laterally for 10 s.
df_approach|Closing down|Defending|skill|1|df_stance,mv_accel|Sprinting to the ball carrier then slowing to arrive balanced.|Closing a full-back down and braking at 1–2 m.|Arrives balanced (not lunging) 8/10.
df_jockey|Jockeying|Defending|skill|1|df_stance|Backing off at arm's length, delaying the attacker.|Delaying a winger until help arrives.|Delays attacker 5 s without being beaten.
df_show|Showing one way|Defending|skill|1|df_jockey,df_approach|Angling the body to force the attacker to the weaker side or touchline.|Showing a winger onto their weak foot.|Attacker goes the shown way 4/5 times.
df_poke|Poke tackle|Defending|subskill|2|df_jockey|Toe-poking the ball away when it's exposed.|Nicking the ball off a loose touch.|Wins 3/5 loose touches cleanly.
df_block|Block tackle|Defending|skill|2|df_stance,lw_fouls|Putting the inside of the foot through the ball with body weight.|50-50 in midfield.|Wins 3/5 block tackles legally.
df_timing|Tackle timing|Defending|skill|1|df_jockey,aw_read_cues|Choosing the moment to tackle: on a heavy touch or when the ball is exposed.|Waiting for the attacker's touch to go long.|Tackle success > 60% in 1v1 drills.
df_slide|Slide tackle|Defending|skill||df_block,df_timing,lw_fouls|Sliding to win or block the ball as a last resort.|Recovery slide to stop a cross.|Wins the ball without contact 4/5 on soft surface.
df_intercept|Interception|Defending|skill|1|aw_anticipate,mv_accel|Reading and stepping in front of a pass.|Stepping in front of a striker to cut out a pass.|Intercepts 3+ passes in a 5-min SSG.
df_duel|Physical duel / shoulder charge|Defending|skill|2|mv_strength,df_stance,lw_fouls|Using legal shoulder-to-shoulder contact to win the ball.|Muscling a striker off a long ball.|Wins 50%+ of shoulder duels legally.
df_recovery|Recovery run|Defending|skill|2|mv_rsa,aw_scan|Sprinting back goal-side after losing position.|Full-back racing back on a counter.|Gets goal-side within 5 s, 4/5.
df_1v1|1v1 defending|Defending|skill|1|df_jockey,df_timing,df_poke|Combining stance, showing and timing to stop an attacker.|Shutting down a winger with no cover.|Stops > 60% of live 1v1s.
df_marking|Marking (goal-side)|Defending|skill|1|df_stance,aw_scan|Staying between opponent and goal, seeing ball and player.|Tracking a striker's run into the box.|Stays goal-side through 5 movement reps.
df_blockshot|Blocking shots & crosses|Defending|skill|2|df_stance,df_timing|Getting body in line to block, arms behind.|Blocking a shot from the edge of the box.|Blocks 3/5 without handball.
df_clear|Clearances|Defending|skill|2|sh_instep,hd_defensive,aw_decision|Getting the ball high, far and wide when under pressure.|Volleying a loose ball into the stands.|Clears 30 m+ out wide 7/10 under pressure.
# ---------- Goalkeeping ----------
gk_stance|GK set position|Goalkeeping|skill|1|mv_balance|Ready stance: feet shoulder-width, weight forward, hands ready.|Setting as the striker shoots.|Set before every shot in a 10-shot drill.
gk_wcatch|Catching (diamond & W grip)|Goalkeeping|skill|1|gk_stance,mv_coord|Catching chest-height and above with thumbs-behind-ball W shape.|Catching a shot at head height.|9/10 clean catches at medium pace.
gk_scoop|Scoop catch (low balls)|Goalkeeping|skill|1|gk_stance|Getting body behind ground and low balls and scooping them up.|Gathering a low shot to the stomach.|10/10 low balls gathered with body behind.
gk_footwork|GK footwork|Goalkeeping|skill|1|gk_stance,mv_agility|Shuffles and crossovers to stay set while moving across goal.|Moving across goal as the ball is switched.|Stays square across 5 positions.
gk_angles|Positioning & angles|Goalkeeping|concept|1|gk_footwork|Positioning on the line between ball and goal centre and closing angles.|Stepping out to narrow the near post.|Correct position for 8/10 ball positions.
gk_collapse|Collapse dive|Goalkeeping|skill|1|gk_wcatch,gk_scoop|Dropping sideways onto the ball for shots close to the body.|Saving a low shot just wide of the feet.|Saves 8/10 low shots both sides.
gk_dive|Extension dive|Goalkeeping|skill|1|gk_wcatch,gk_scoop,mv_jump|Pushing off the near foot to reach shots towards corners.|Full-stretch save to the top corner.|Reaches 6/10 corner shots.
gk_parry|Parrying & deflecting|Goalkeeping|skill|2|gk_dive|Pushing shots wide/over when they can't be held.|Tipping a long shot over the bar.|Parries land away from danger 7/10.
gk_highball|Claiming crosses & high balls|Goalkeeping|skill|1|gk_wcatch,mv_jump,aw_flight|Attacking crosses at the highest point, calling 'keeper'.|Catching a corner above crowded players.|Claims 7/10 crosses in traffic.
gk_punch|Punching|Goalkeeping|subskill||gk_wcatch,mv_jump|Punching high, far and wide when catching is unsafe.|Two-fist punch out of a crowded six-yard box.|Punches clear the box 6/10.
gk_1v1|Smothering 1v1s|Goalkeeping|skill|1|gk_angles,gk_collapse,mn_courage|Closing down and making a big shape to stop a breakaway.|Spreading to block a one-on-one.|Stops 4/10 breakaways.
gk_throw|Throw & roll distribution|Goalkeeping|skill|2|gk_wcatch|Overarm, sidearm and bowling distribution to start attacks.|Javelin throw to a winger on the halfway line.|Lands at teammate's feet 8/10 to 30 m.
gk_kick|Goal kicks, punts & drop-kicks|Goalkeeping|skill|2|sh_instep|Long kicking from the ground and from hands.|Drop-kick to the striker.|Reaches target zone 6/10.
gk_feet|Playing with the feet|Goalkeeping|skill|1|ps_inside,rc_directional,aw_scan|Receiving back-passes and passing out under pressure.|Keeper plays around a pressing striker.|90% pass completion in build-up drill.
gk_command|Commanding the box|Goalkeeping|skill|2|gk_angles,mn_comm|Organising defenders and dominating the area.|Calling the wall and marking at corners.|Clear, early calls every set piece.
gk_penalty|Penalty saving|Goalkeeping|skill||gk_dive,aw_read_cues|Reading the taker's run-up and hips, staying big.|Reading hip angle and diving early enough.|Saves 2/10 penalties in practice.
gk_sweeper|Sweeper-keeper|Goalkeeping|skill|2|gk_feet,gk_angles,aw_anticipate|Coming off the line to clear balls played behind a high line.|Rushing out to clear a through ball.|Correct come/stay decision 8/10.
# ---------- Awareness / game intelligence ----------
aw_scan|Scanning (checking shoulders)|Awareness|skill|1||Looking around before receiving to build a picture of the field.|Two shoulder checks before the ball arrives.|Scans 2+ times before 8/10 receptions.
aw_flight|Judging ball flight|Awareness|skill|2|mv_coord|Predicting where a high or bouncing ball will land.|Getting under a lofted pass early.|Arrives at landing spot on 8/10 throws.
aw_space|Recognising space|Awareness|concept|1|aw_scan|Seeing where gaps and free areas are on the pitch.|Spotting space behind a full-back.|Points to the biggest open space when play freezes.
aw_read_cues|Reading body cues|Awareness|skill|2|aw_scan|Reading opponents' hips, plant foot and eyes to predict actions.|Seeing the attacker's hips open before a pass.|Predicts direction correctly 7/10 clips.
aw_read_runs|Reading teammates' runs|Awareness|skill|1|aw_scan,aw_space|Seeing when and where a teammate will run.|Noticing the striker curling behind the centre-back.|Identifies run before it starts 6/10.
aw_anticipate|Anticipation|Awareness|skill|1|aw_read_cues,aw_flight|Moving before the ball is played based on what you read.|Starting to step in before the pass leaves the foot.|First to the second ball 6/10 in SSG.
aw_decision|Decision-making: pass, dribble or shoot|Awareness|skill|1|dr_close,ps_inside,sh_placement|Choosing the best option at the right time.|Passing instead of shooting from a tight angle.|Coach agrees with 7/10 choices in video review.
# ---------- Individual tactics (attacking) ----------
ta_support|Support angles|Tactics – individual|principle|1|aw_space,ps_inside|Offering a passing angle off the ball carrier's line of pressure.|Moving to a diagonal so the pass isn't blocked.|Always offers a clear angle in a 3v1 rondo.
ta_create_space|Checking runs (check away, check back)|Tactics – individual|skill|1|ta_offball,aw_read_cues|Moving away from the ball to pull a marker, then returning to receive.|Striker drifts off then darts short.|Gets free from a marker 3/5 times.
ta_offball|Off-the-ball runs|Tactics – individual|skill|1|aw_space,mv_agility|Well-timed runs into space to receive or drag defenders.|Diagonal run behind the full-back.|Makes a forward run on 4/5 transitions.
ta_onside|Timing runs to stay onside|Tactics – individual|skill|2|ta_offball,lw_offside|Bending or delaying runs to stay level until the pass.|Curving along the line before bursting.|Onside on 8/10 through-ball runs.
ta_width_depth|Width & depth|Tactics – individual|principle|1|ta_support|Stretching the opponent wide and long to open space.|Winger stays touchline-wide.|Team holds width in a 6v6 without prompting.
ta_overlap|Overlap & underlap|Tactics – individual|skill|2|ta_offball,ta_width_depth|Running around (overlap) or inside (underlap) the ball carrier.|Full-back overlaps the winger.|Times overlap to arrive as winger releases.
ta_thirdman|Third-man runs|Tactics – individual|skill|2|ta_offball,ps_wall|A run timed for a pass from a player who isn't the original passer.|A→B lay-off, C already running onto B's pass.|Completes a third-man pattern 3/5 live.
ta_box|Movement in the box|Tactics – individual|skill|1|ta_offball,aw_flight|Near-post, far-post and cut-back zones; losing the marker.|Darting to the near post ahead of the defender.|Gets to a scoring zone free on 5/10 crosses.
ta_combination|Combination play|Tactics – individual|skill|1|ps_wall,ps_takeover|Linking quick passes and runs to break defences.|1-2, overlap and cross in one move.|Unlocks a 4v3 to goal 3/5 times.
# ---------- Team tactics ----------
tm_positions|Positions & roles|Team tactics|concept|2|lw_rules|What each position is responsible for in and out of possession.|A full-back's job when the team attacks.|Explains duties of 4 positions.
tm_formation|Formations|Team tactics|concept|2|tm_positions,ta_width_depth|How players are arranged (4-3-3, 4-4-2, 3-5-2…) and why.|Recognising a 4-4-2 out of possession.|Draws a formation and names its weak spaces.
tm_lines|Lines & half-spaces|Team tactics|concept|1|tm_formation,aw_space|Seeing the opponent's lines (defence, midfield, attack) and the channels between them.|Finding space between their midfield and defence.|Identifies 'between the lines' space in video.
tm_attack|Principles of attack|Team tactics|principle|1|ta_width_depth,ta_support,ta_offball|Penetration, support, width, mobility, improvisation.|Choosing penetration first, then support.|Names and spots all 5 in a clip.
tm_defend|Principles of defence|Team tactics|principle|1|df_jockey,df_marking|Pressure, cover, balance, delay, compactness.|First defender presses, second covers.|Takes correct 1st/2nd/3rd defender role in 3v3.
tm_cover|Cover & balance|Team tactics|skill|1|tm_defend,df_1v1|Second defender covers the first; third balances the far side.|CB covers behind the full-back who presses.|Correct cover angle 8/10 in 2v2.
tm_compact|Compactness & shape|Team tactics|principle|1|tm_cover,tm_formation|Keeping short distances between and across lines.|Back four and midfield 10–15 m apart.|Unit stays compact while shifting across.
tm_backline|Back-line unit & offside trap|Team tactics|skill|2|tm_compact,lw_offside,mn_comm|Stepping up and dropping as one line.|Back four steps up together on a back pass.|Line stays flat on 8/10 cues.
tm_zonal|Zonal vs man marking|Team tactics|concept|2|tm_compact,df_marking|Defending spaces vs. defending specific players, and hybrids.|Zonal at corners, man-marking the playmaker.|Explains pros/cons and executes both.
tm_press|Pressing & pressing triggers|Team tactics|skill|1|tm_compact,df_approach,aw_read_cues,mv_rsa|Coordinated pressure on cues like a back pass or poor touch.|Striker curves run to cut the CB-CB pass.|Team presses together on 4/5 triggers.
tm_lowblock|Low-block defending|Team tactics|skill|2|tm_compact,df_blockshot|Sitting deep and narrow to deny space in front of goal.|Protecting a lead with two banks of four.|Concedes no clear chance in a 10-min block drill.
tm_possession|Keeping possession|Team tactics|skill|1|ta_support,ps_onetouch,rc_halfturn,ta_rondo|Circulating the ball patiently with good angles and movement.|Rondos and positional games.|Keeps 10+ passes in a 5v3.
tm_buildup|Building from the back|Team tactics|skill|2|tm_possession,tm_formation,ps_pressure,gk_feet|Playing out from keeper and defenders through the thirds.|CBs split wide, pivot drops in.|Progresses past first press 3/5.
tm_transition|Transitions|Team tactics|principle|1|tm_attack,tm_defend|Reacting instantly when the ball changes possession.|Losing the ball → immediate reaction.|Team reacts within 2 s on 4/5 turnovers.
tm_counter|Counter-attacking|Team tactics|skill|1|tm_transition,dr_speed,ps_through,ta_offball|Attacking fast before the opponent re-organises.|Win the ball, three passes, shot.|Shoots within 10 s on 3/5 regains.
tm_counterpress|Counter-pressing|Team tactics|skill|2|tm_transition,tm_press|Pressing instantly after losing the ball to win it back high.|Swarming the ball within 5 s of losing it.|Regains within 6 s on 3/5 losses.
tm_overload|Overloads & superiority|Team tactics|principle|2|tm_possession,aw_numbers|Creating extra numbers or better positions in one area.|Full-back inverts to make a 3v2 in midfield.|Creates a free player in 4/5 build-ups.
tm_management|Game management|Team tactics|skill|2|tm_transition,tm_lowblock,tm_possession,mn_composure|Adapting tempo and risk to the score and time.|Slowing the game when 1-0 up late on.|Coach-rated good decisions in final 10 min.
# ---------- Set pieces ----------
sp_throw|Throw-in technique|Set pieces|skill|2|lw_rules,mv_coord|Legal throw: both feet down, both hands, from behind the head.|Quick throw to a teammate's feet.|10/10 legal throws.
sp_corner_delivery|Corner delivery|Set pieces|skill|2|ps_cross|Inswinging/outswinging corners into target zones.|Inswinger to the near post.|5/10 corners into a chosen zone.
sp_corner_attack|Attacking corners|Set pieces|skill|2|ta_box,sh_header,sp_corner_delivery|Runs, screens and timing to score from corners.|Near-post run to flick on.|Team scores/creates on 2/10 rehearsed corners.
sp_corner_defend|Defending corners|Set pieces|skill|2|tm_zonal,hd_defensive,gk_command|Zonal and man assignments for defending corners.|Zonal line at the 6-yard box plus markers.|Clears 8/10 practice corners.
sp_freekick_routine|Free-kick routines|Set pieces|skill||ps_weight,lw_rules|Rehearsed indirect and direct free-kick patterns.|Dummy run then square pass for a shot.|Executes 2 rehearsed routines correctly.
sp_wall|Defending free kicks (the wall)|Set pieces|skill||gk_angles,mn_comm|Keeper sets the wall; players hold line and jump together.|Keeper lines the wall over the near post.|Wall set in < 10 s with correct numbers.
# ---------- Mental ----------
mn_comm|Communication|Social|skill|1|so_teammate|Short, clear, early calls: 'man on', 'time', 'keeper'.|Calling 'turn!' to a teammate with time.|Gives 1+ useful call per minute in SSG.
mn_focus|Concentration|Mental|skill|2||Staying switched on through stoppages and long spells.|Tracking a runner after 80 minutes.|No switch-off goals in 3 matches.
mn_composure|Composure under pressure|Mental|skill|1|mn_focus|Staying calm and executing when the stakes are high.|Passing calmly while being pressed late on.|Technique holds up in pressure drills.
mn_resilience|Resilience after mistakes|Mental|skill|2|mn_try|Recovering quickly from errors.|Asking for the ball again after giving it away.|Next action after an error is positive.
mn_courage|Courage in challenges|Mental|skill|2||Willingness to block, head and go into duels safely.|Throwing the body in front of a shot.|Commits to 50-50s in practice.
mn_leader|Leadership & organising|Social|skill||mn_comm,mn_composure,tm_formation|Organising teammates and setting standards.|Captain reorganising the shape after a sub.|Teammates follow their calls.
mv_warmup|Warm-up & cool-down routine|Movement|skill|2|mv_run|Preparing the body with movement and ball work, then cooling down; FIFA 11+ for older players.|Dynamic warm-up with a ball before training.|Leads a 10-minute warm-up without prompts.
mv_recovery|Recovery, sleep & nutrition|Movement|concept||mv_endurance,hl_food,hl_sleep|Rest, sleep, food and hydration that let training turn into improvement.|Refuelling and rehydrating after a match.|Explains their own match-day eating and sleep plan.
ps_takeover|Take-over|Passing|skill|2|dr_close,ta_support|Dribbler and teammate cross paths; the teammate takes the ball, or the dribbler keeps it as a dummy.|Winger and full-back swap on the touchline.|Completes 4/5 take-overs past a passive defender.
ps_double|Double pass|Passing|subskill||ps_wall|Two wall passes in a row with the same partner to beat two defenders.|1-2, then 1-2 again through midfield.|Completes 3/5 double passes vs passive defenders.
ps_heelflick|Heel & flick passes|Passing|subskill||ps_outside|Short passes with the heel or a flick of the outside of the foot, often to a runner behind.|Back-heel to an overlapping midfielder.|6/10 heel/flick passes reach a target at 5 m.
ps_dummy|Dummy (letting the ball run)|Passing|subskill||rc_directional,dr_feint|Shaping to receive, then letting the ball run through to a teammate.|Stepping over a cross so it reaches the player behind.|Ball reaches the intended teammate 4/5 times.
sh_acrobatic|Scissor & bicycle kicks|Shooting|skill||sh_volley,mv_jump|Airborne volleys struck sideways or overhead.|Scissor volley from a cross to the back post.|3/10 on target from tossed balls, on soft ground.
hd_diving|Diving header|Heading|subskill||hd_power|Launching horizontally to head a low cross.|Diving to meet a cross at the near post.|4/10 on target from soft service.
df_track|Tracking runners|Defending|skill|2|df_marking,mv_rsa|Following an opponent's run so they can't receive free.|Midfielder tracks a runner into the box.|Stays goal-side of a runner 4/5 times.
gk_recover|Recovering to the set position|Goalkeeping|skill|2|gk_stance|Getting up and set again quickly after going down.|Saving, getting up and setting for the rebound.|Back up and set within 2 s, 8/10.
aw_numbers|Reading numbers up and down|Awareness|skill|2|aw_space|Spotting where your team has more or fewer players than the opponents.|Seeing a 3v2 on the far side.|Calls 'numbers up' correctly on 4/5 freeze-frames.
tm_systems|Switching systems in a game|Team tactics|skill||tm_formation,tm_compact|Playing at least two systems and changing between them during play.|Switching 4-3-3 to 4-4-2 to see out a lead.|Team re-shapes within 30 s of the call.
mn_fairplay|Fair play & sportsmanship|Social|skill|1|so_share|Playing by the rules and respecting teammates, opponents and referees.|Helping an opponent up after a challenge.|No dissent or diving across 3 matches.
mn_analysis|Reviewing your own game|Mental|skill||mn_focus|Reflecting on what worked, at half-time and after matches, later with video.|Naming one thing to change at half-time.|Gives 2 specific, accurate observations after a match.
mn_selftalk|Goal setting, imagery & self-talk|Mental|skill||mn_composure,mn_focus|Mental routines to prepare, focus and bounce back.|Visualising a penalty before stepping up.|Sets and reviews a weekly goal for 4 weeks.
# ---------- Added from Edison United (EUSA), JFA, KNVB, RBFA, FC Barcelona, The FA ----------
mv_abc|Movement basics: run, jump, throw, catch, kick|Movement|skill|1||Lots of different movements, often with a ball or hoop, before any football technique.|Rolling-dodge games and hopping through hoops.|Can run, hop, jump two-footed, throw and catch a big ball, and kick a still ball.
mv_tag|Chasing & dodging games|Movement|skill|2|mv_abc|Tag games that build quick feet, stopping and swerving without being told how.|Dribble-tag where a tagged player freezes until freed.|Dodges a tagger for 20 s in a small area without falling.
bm_feel|Ball feeling: hands, feet, whole body|Ball mastery|skill|1|mv_abc|Getting used to the ball with every body part: rolling, throwing, catching, sitting on it, steering it.|Tracing chalk shapes on the ground with the ball at your feet.|Stops a rolling ball 5 different ways (sole, both feet, sit on it…).
bm_bells|Bells (foot-to-foot taps)|Ball mastery|subskill|2|bm_toetaps|Tapping the ball quickly between the insides of both feet.|Shuffling the ball while waiting for a defender to commit.|30 clean bells in 30 s without the ball rolling away.
bm_pushpull|Push-pull|Ball mastery|subskill|2|bm_pullback|Pushing the ball forward with the laces and pulling it back with the sole.|Teasing a defender in and out before going past.|10 push-pulls each foot, ball never more than a step away.
bm_swipes|Swipes (sole across the body)|Ball mastery|subskill|2|bm_toetaps|Rolling the ball sideways across the body with the sole, then the outside.|Shifting the ball away from a lunge.|10 swipes each way, each foot, keeping balance.
bm_lturn|L-turn|Ball mastery|subskill|2|bm_pullback,bm_insideout|Pull back with the sole, then push behind the standing leg with the inside of the same foot.|Changing direction 90° away from pressure.|5/5 clean L-turns each foot at walking pace, 3/5 at jogging pace.
bm_chop|Ronaldo chop|Ball mastery|subskill||bm_turn_inside,bm_lturn|Chopping the ball behind the standing leg with the inside of the other foot.|Winger stops a run and chops back inside.|4/5 chops each side while dribbling at a cone.
bm_roulette|Roulette (Zidane / Maradona turn)|Ball mastery|subskill||bm_pullback,bm_weakfoot,mv_balance|A 360° spin using the sole of one foot then the other, shielding the ball while turning.|Spinning off a defender in midfield.|3/5 smooth roulettes each way past a static defender.
dr_stopgo|Stop-and-go|Dribbling|subskill|2|bm_pullback,dr_speed|Stopping the ball dead with the sole, then exploding away again.|Freezing a chasing defender then sprinting off.|Defender overruns the stop 3 times out of 5.
rc_farfoot|Receiving across the body (back foot)|Receiving|skill|1|rc_inside,bm_weakfoot|Letting the ball run across you to take it with the foot farther from the passer.|Taking the pass on the back foot so the body opens up the field.|8/10 passes received on the back foot, facing forward.
rc_turn2|Turning in two touches|Receiving|skill|2|rc_farfoot,bm_turn_inside|First touch to turn the chest into new space, second touch to go.|Receiving from the keeper and turning upfield.|Turns 180° in 2 touches 8/10 with a passive defender.
ta_2v2|Playing 2v2: attack and defend with a partner|Tactics – individual|skill|1|dr_close,mv_tag|The smallest real game: decide alone or together, win the ball back, score.|A pass or a dribble decides most 2v2 goals.|In a 2v2, uses both passing and dribbling to score at least once each.
ta_rondo|Rondos (keep-away in a circle)|Team tactics|skill|1|ps_inside,rc_inside|Possession in a small space with players holding positions around defenders in the middle.|4v1 or 5v2 rondo at the start of training.|10 passes in a 4v1 rondo with no more than 2 touches each.
ta_triangles|Triangles & diamonds|Team tactics|concept|1|ta_support,aw_space|Making passing shapes so the ball always has two ways to go.|Three players form a triangle around the ball carrier.|In a 4v4 game, the team keeps a triangle shape around the ball for 5 passes.
ta_positional|Positional play (juego de posición)|Team tactics|principle|2|tm_possession,tm_formation|Occupying space in a structured way so the free player can be found between lines.|Full-back wide and high, winger inside the half-space.|In an 8v6, the team finds the free player 3 times in 5 attacks.
ta_allroles|Knowing every position|Team tactics|concept|2|tm_positions,tm_formation|Knowing the job, references and duties of other positions, not just your own.|A midfielder covering at centre-back when needed.|Can explain the job of 3 positions other than their own.
mn_fun|Loving the game|Mental|skill|1||Wanting to play again and again; enjoyment comes first at every age.|Bringing a ball to the park after school.|Asks to play outside of practice; smiles in games.
mn_try|Brave to try, OK to fail|Mental|skill|1|mn_fun|Trying new things without fear, and seeing mistakes as part of learning.|Trying a new move in a game even after losing the ball last time.|Tries a new move in a game at least once per session.
mn_creative|Creativity|Mental|skill|1|mn_try,dr_close|Finding your own solutions instead of following a script.|Inventing a fake no coach taught.|Solves the same 1v1 in 3 different ways.
mn_confidence|Confidence on the ball|Mental|skill|1|mn_try,dr_close|Wanting the ball and believing you can keep it.|Calling for the ball when marked.|Asks for the ball in tight spaces in games.
mn_practice|Practising on your own|Mental|skill|2|mn_fun,bm_toetaps|Daily solo ball work, about 15 minutes, at home or in the park.|Toe taps and juggling while waiting for dinner.|Keeps a 15-minute practice log for 3 weeks.
mn_winlose|Handling winning and losing|Mental|skill|2|mn_fun|Being a good winner and a good loser; learning from both.|Shaking hands after a loss without sulking.|Shakes hands and names one thing learned after each game.
so_share|Playing with others|Social|skill|1||Sharing the ball, taking turns and playing with any team-mate, not just friends.|Swapping teams at a festival and still having fun.|Happy to play in a new mixed team.
so_listen|Listening & copying a demo|Social|skill|1||Watching a demo, listening, and copying what the coach shows.|Copying a favourite player's move after seeing it.|Repeats a shown move after one demo.
so_teammate|Being a good team-mate|Social|skill|1|so_share|Encouraging others, celebrating together, helping after mistakes.|Running to help a team-mate up.|Says something encouraging to a team-mate each game.
so_feedback|Giving & taking feedback|Social|skill|2|so_teammate,mn_comm|Telling team-mates what helps in a kind, specific way, and accepting their ideas too.|'Next time, show for the ball earlier.'|Gives one useful, kind tip after a game; accepts one.
hl_hurt|Speaking up when hurt or ill|Healthy habits|skill|1||Telling an adult straight away when something hurts or you feel unwell.|Stopping and telling the coach about a sore ankle.|Knows to tell an adult; names who to tell.
hl_ready|Being ready to play|Healthy habits|skill|2|hl_hurt|Shin pads, water bottle, right shoes, on time.|Packing your own bag the night before.|Arrives with full kit and water 3 weeks running.
hl_food|Eating for energy|Healthy habits|skill|2|hl_ready|Staple food for energy, protein and dairy for growing, fruit and veg for staying well.|A banana and water before a game.|Can name a good pre-game snack and drink.
hl_sleep|Sleep & screen time|Healthy habits|skill|2|hl_ready|Enough sleep to grow and learn; screens off before bed.|Going to bed on time before a tournament.|Keeps a sleep log for a week at the recommended hours.
"""

# Encompassings: practising the skill on the left also exercises the component skills on the right.
# weight = share of a full review credited to the component (0-1). Components must be prerequisites (direct or indirect).
ENCOMPASS = r"""
ps_accuracy: ps_inside=1
ps_weight: ps_accuracy=0.8
ps_weakfoot: ps_inside=0.5, bm_weakfoot=0.6
ps_onetouch: ps_weight=0.6, rc_cushion=0.4
ps_wall: ps_onetouch=0.7
ps_driven: ps_accuracy=0.4
ps_lofted: ps_accuracy=0.3
ps_chip: ps_lofted=0.5
ps_through: ps_weight=0.7, aw_read_runs=0.6
ps_switch: ps_lofted=0.8, aw_scan=0.5
ps_cross: ps_driven=0.5, dr_speed=0.4
ps_cutback: ps_inside=0.6, dr_speed=0.4
ps_linebreak: ps_driven=0.7, ps_through=0.5, tm_lines=0.5
ps_pressure: ps_onetouch=0.6, rc_halfturn=0.5
ps_disguise: ps_weight=0.5, dr_feint=0.4
rc_cushion: rc_inside=1
rc_directional: rc_cushion=0.8, dr_close=0.3
rc_halfturn: rc_directional=0.8, aw_scan=0.6
rc_pressure: rc_halfturn=0.6, dr_shield=0.6
rc_holdup: rc_pressure=0.7, rc_chest=0.5
rc_chest: rc_thigh=0.3, aw_flight=0.5
rc_layoff: rc_cushion=0.6, ps_inside=0.6
dr_speed: dr_close=0.5, mv_accel=0.5
dr_headup: dr_close=0.7, aw_scan=0.7
dr_pace: dr_speed=0.8
dr_direction: dr_close=0.6
dr_feint: dr_direction=0.7
dr_1v1: dr_direction=0.7
dr_shield: dr_close=0.4
dr_escape: dr_shield=0.6, bm_turn_inside=0.4, bm_turn_outside=0.4, dr_headup=0.5
dr_carry_lines: dr_speed=0.6, dr_headup=0.6
sh_firsttime: sh_placement=0.7, ps_onetouch=0.4
sh_curl: sh_placement=0.5, sh_instep=0.4
sh_1v1: sh_placement=0.6, dr_speed=0.5, aw_decision=0.4
sh_long: sh_instep=0.8, sh_curl=0.4
sh_freekick: sh_curl=0.8, sh_long=0.5
sh_penalty: sh_placement=0.6
sh_volley: sh_instep=0.5, rc_aerial_foot=0.3
sh_header: hd_power=0.7, hd_jump=0.6
hd_defensive: hd_jump=0.7, hd_power=0.7
hd_duel: hd_jump=0.7
df_show: df_jockey=0.8, df_approach=0.6
df_1v1: df_jockey=0.7, df_timing=0.7, df_poke=0.4
df_timing: df_jockey=0.5
df_slide: df_timing=0.5, df_block=0.4
df_clear: hd_defensive=0.4, sh_instep=0.3
gk_dive: gk_wcatch=0.5
gk_parry: gk_dive=0.8
gk_1v1: gk_angles=0.6, gk_collapse=0.6
gk_highball: gk_wcatch=0.6
gk_sweeper: gk_feet=0.6, gk_angles=0.5
gk_penalty: gk_dive=0.7
gk_command: gk_angles=0.5
ta_onside: ta_offball=0.8
ta_overlap: ta_offball=0.7
ta_thirdman: ta_offball=0.6, ps_wall=0.5
ta_combination: ps_wall=0.7, ps_takeover=0.4
ta_box: ta_offball=0.6
tm_possession: ta_support=0.7, ps_onetouch=0.6, rc_halfturn=0.5
tm_buildup: tm_possession=0.6, ps_pressure=0.6, gk_feet=0.3
tm_press: tm_compact=0.5, df_approach=0.7
tm_counterpress: tm_press=0.7, tm_transition=0.6
tm_counter: tm_transition=0.6, dr_speed=0.5, ps_through=0.5
tm_overload: tm_possession=0.6
tm_compact: tm_cover=0.6
tm_backline: tm_compact=0.6
tm_lowblock: tm_compact=0.7, df_blockshot=0.5
sp_corner_attack: ta_box=0.6, sh_header=0.6, sp_corner_delivery=0.4
sp_corner_defend: hd_defensive=0.6, gk_command=0.4
sp_corner_delivery: ps_cross=0.8
ta_create_space: ta_offball=0.6
mv_rsa: mv_accel=0.6, mv_endurance=0.5
ps_double: ps_wall=0.8
ps_takeover: dr_close=0.4
sh_acrobatic: sh_volley=0.6
hd_diving: hd_power=0.5
df_track: df_marking=0.6

bm_chop: bm_turn_inside=0.6, bm_lturn=0.5
bm_roulette: bm_pullback=0.6
bm_lturn: bm_pullback=0.6
bm_pushpull: bm_pullback=0.7
dr_stopgo: bm_pullback=0.5, dr_speed=0.4
rc_turn2: rc_farfoot=0.7, bm_turn_inside=0.4
ta_rondo: ps_inside=0.6, rc_inside=0.6
ta_triangles: ta_support=0.6
ta_positional: tm_possession=0.6
ta_2v2: dr_close=0.5
mv_tag: mv_abc=0.5
"""

def parse_enc():
    out = []
    for ln in ENCOMPASS.strip().splitlines():
        if not ln.strip(): continue
        tgt, rest = ln.split(":", 1)
        for part in rest.split(","):
            c, w = part.strip().split("=")
            out.append((tgt.strip(), c.strip(), float(w)))
    return out

# Age band where each skill is introduced, with its source.
# "USYS p.." = US Youth Soccer Player Development Model (2014), page cited.
# "USSF" = U.S. Soccer game models page (four moments from U11).  "judgement" = not stated in a source.
CORNER = {
    "Ball mastery": "Technical", "Dribbling": "Technical", "Receiving": "Technical", "Passing": "Technical",
    "Shooting": "Technical", "Heading": "Technical", "Defending": "Technical", "Goalkeeping": "Technical",
    "Awareness": "Tactical", "Tactics – individual": "Tactical", "Team tactics": "Tactical",
    "Set pieces": "Tactical", "Laws": "Tactical",
    "Movement": "Physical", "Healthy habits": "Physical",
    "Mental": "Psychological", "Social": "Social",
}
BANDS = ["U6", "U8", "U10", "U12", "U14", "U16", "U18"]
AGES = r"""
lw_rules U8 USYS p57-62
lw_fouls U8 USYS p62
lw_offside U12 USYS p74
mv_balance U6 USYS p54
mv_coord U8 USYS p59
mv_run U6 USYS p54
mv_accel U8 USYS p54 (start and stop), p70-74
mv_agility U8 USYS p59
mv_jump U6 USYS p54
mv_strength U10 USYS p64-68
mv_endurance U10 USYS p64-68
mv_rsa U14 USYS p79
mv_warmup U6 USYS p54
mv_recovery U14 USYS p79, p94
bm_surfaces U6 USYS p54-57; EUSA U5/U6 (inside, outside, sole, laces)
bm_toetaps U6 USYS p54-57
bm_insideout U6 judgement
bm_pullback U6 EUSA U5/U6 (pull back with sole)
bm_juggle_feet U8 USYS p59
bm_juggle_body U10 judgement
bm_weakfoot U8 USYS p59; KNVB two-footedness (hobbit.football)
bm_turn_inside U8 EUSA U7/U8 (U-turn, inside cut); USYS p64-68
bm_turn_outside U8 EUSA U7/U8 (outside cut); USYS p64-68
bm_turn_cruyff U12 judgement
bm_turn_stepover U12 judgement
dr_close U6 USYS p54-57; EUSA U5/U6
dr_speed U10 USYS p64-68
dr_headup U10 USYS p35, p64
dr_pace U10 judgement
dr_direction U8 USYS p59
dr_feint U10 USYS p67
dr_stepover U12 USYS p73
dr_scissors U12 USYS p73
dr_elastico U14 judgement
dr_croqueta U14 judgement
dr_1v1 U8 USYS p59; EUSA 1v1 competitions; RBFA 1v1 for young children
dr_shield U10 EUSA U7/U8 and U9/U10 (shielding); USYS p80 under pressure
dr_escape U14 USYS p80
dr_carry_lines U16 judgement
rc_inside U8 USYS p59
rc_sole U8 USYS p59
rc_cushion U10 USYS p64-68
rc_halfturn U12 judgement
rc_directional U12 USYS p70-74
rc_thigh U12 USYS p70-74
rc_chest U12 USYS p70-74
rc_aerial_foot U10 USYS p64-68
rc_pressure U14 judgement
rc_holdup U16 judgement
rc_layoff U12 judgement
ps_inside U8 USYS p59
ps_accuracy U10 USYS p64-68
ps_weight U10 USYS p64-68
ps_weakfoot U8 USYS p59
ps_onetouch U10 judgement
ps_wall U10 USYS p64
ps_takeover U10 USYS p64
ps_double U14 USYS p80
ps_driven U10 USYS p64-68
ps_lofted U12 USYS p70-74
ps_chip U12 USYS p70-74
ps_outside U10 USYS p64-68
ps_heelflick U12 USYS p70-74
ps_dummy U14 USYS p83
ps_through U14 judgement
ps_switch U12 USYS p75
ps_cross U10 USYS p65
ps_cutback U12 USYS p70-74
ps_disguise U14 judgement
ps_linebreak U16 judgement
ps_pressure U14 judgement
sh_placement U8 USYS p59
sh_instep U10 USYS p64-68
sh_firsttime U12 judgement
sh_volley U12 USYS p70-74
sh_halfvolley U12 USYS p70-74
sh_curl U12 USYS p70-74
sh_chip U14 USYS p79-84
sh_weakfoot U10 judgement
sh_1v1 U12 judgement
sh_long U14 judgement
sh_header U12 USYS p73
sh_penalty U12 judgement
sh_freekick U14 judgement
sh_acrobatic U16 USYS p85-91
hd_basic U10 USYS p65
hd_jump U12 USYS p73
hd_power U12 USYS p73
hd_flick U14 USYS p83
hd_defensive U12 USYS p73
hd_duel U14 judgement
hd_diving U14 USYS p83
df_stance U8 judgement
df_approach U10 USYS p64-68
df_jockey U10 USYS p64-68
df_show U14 USYS p81
df_poke U10 judgement
df_block U8 USYS p59
df_timing U10 judgement
df_slide U12 USYS p70-74
df_intercept U12 judgement
df_duel U14 USYS p83
df_recovery U14 USYS p81
df_track U14 USYS p81
df_1v1 U10 USYS p64-68
df_marking U10 USYS p64-68
df_blockshot U14 judgement
df_clear U12 judgement
gk_stance U10 USYS p64-68
gk_recover U10 USYS p64-68
gk_wcatch U10 USYS p64-68
gk_scoop U10 judgement
gk_footwork U10 USYS p64-68
gk_angles U12 USYS p70-74
gk_collapse U14 USYS p79-84
gk_dive U12 USYS p70-74
gk_parry U12 USYS p70-74
gk_highball U14 USYS p79-84
gk_punch U12 USYS p70-74
gk_1v1 U16 USYS p85-91
gk_throw U10 USYS p64-68
gk_kick U10 USYS p64-68
gk_feet U18 USYS p95-96
gk_command U12 USYS p70-74
gk_penalty U14 USYS p79-84
gk_sweeper U18 USYS p95-96
aw_scan U10 USYS p35, p64, p92
aw_flight U10 USYS p56, p64-68
aw_space U10 USYS p65
aw_read_cues U10 judgement
aw_read_runs U14 USYS p81
aw_anticipate U12 USYS p24
aw_decision U8 USYS p59
aw_numbers U14 USYS p80
ta_support U10 USYS p65
ta_create_space U14 USYS p81, p87
ta_offball U10 USYS p64-68 (2v1 attacking); p81
ta_onside U12 USYS p74
ta_width_depth U10 USYS p65
ta_overlap U12 USYS p71
ta_thirdman U16 USYS p87
ta_box U12 USYS p70-74
ta_combination U10 USYS p64
tm_positions U8 USYS p59
tm_formation U10 USYS p66
tm_lines U16 judgement
tm_attack U10 USYS p64-68
tm_defend U12 USYS p64-74 (1st and 2nd defender roles)
tm_cover U12 USYS p70-74
tm_compact U12 USYS p75
tm_backline U16 USYS p88
tm_zonal U14 USYS p79-84
tm_press U14 USYS p80
tm_lowblock U16 USYS p87
tm_possession U12 FCB rondos and ball conservation; judgement on age
tm_buildup U18 USYS p92-98
tm_transition U12 USSF game models; USYS p15
tm_counter U18 USYS p94
tm_counterpress U18 judgement
tm_overload U14 USYS p80
tm_management U18 USYS p95
tm_systems U18 USYS p95
sp_throw U10 USYS p64-68
sp_corner_delivery U12 judgement
sp_corner_attack U12 USYS p70-74
sp_corner_defend U14 USYS p79-84
sp_freekick_routine U10 USYS p68
sp_wall U14 USYS p79-84
mn_comm U10 USYS p64-68
mn_focus U10 USYS p64-68
mn_composure U14 USYS p79-84, p93
mn_resilience U12 USYS p70-74
mn_courage U16 USYS p85-91
mn_leader U16 USYS p86
mn_fairplay U6 USYS p54; FA 4 Corner Model (social)
mn_analysis U12 USYS p70-74, p91
mn_selftalk U16 USYS p87, p93

mv_abc U6 JFA U-6 handbook (movement play: walk, run, throw, jump, kick)
mv_tag U6 JFA U-6 handbook (tag games); EUSA U5/U6 agility games
bm_feel U6 JFA U-6 handbook (ball feeling with the whole body)
bm_bells U8 EUSA U7/U8 skill set
bm_pushpull U8 EUSA U7/U8 skill set
bm_swipes U8 EUSA U7/U8 skill set
bm_lturn U8 EUSA U7/U8 skill set
bm_chop U10 EUSA U9/U10 skill set
bm_roulette U10 EUSA U9/U10 skill set (Zidane, Maradona)
dr_stopgo U10 EUSA U9/U10 skill set
rc_farfoot U8 EUSA U7/U8 (receiving with far foot)
rc_turn2 U10 EUSA U9/U10 (turning in 2 touches)
ta_2v2 U6 KNVB 2v2 for first steps; RBFA 2v2 at U6-U7
ta_rondo U8 FCB rondos (Barça methodology); judgement on age
ta_triangles U10 EUSA U9/U10 (triangle and diamond)
ta_positional U14 FCB positional play
ta_allroles U14 FCB (all players know the other positions)
mn_fun U6 FA Foundation Phase; JFA U-6 handbook; KNVB enjoyment first
mn_try U6 RBFA (mistakes are part of learning); FA Foundation Phase
mn_creative U8 RBFA (creativity, freedom to decide); JFA (free judgement)
mn_confidence U8 EUSA U9/U10 (confidence on the ball); FA Foundation Phase
mn_practice U8 EUSA U7/U8 (15 minutes at home daily)
mn_winlose U8 FA U8/U9 trophy events (learn winning and losing)
so_share U6 JFA U-6 handbook (group play); KNVB mixed tournament teams
so_listen U6 JFA U-6 handbook (copying the coach's demo)
so_teammate U8 FA 4 Corner Model (social)
so_feedback U12 FA 4 Corner Model (social); judgement on age
hl_hurt U6 JFA U-8/U-10 handbook (illness and injury)
hl_ready U8 FA youth rules (shin pads, kit); judgement on age
hl_food U8 JFA U-8/U-10 handbook (eating habits early)
hl_sleep U10 judgement
"""

def parse_ages():
    out = {}
    for ln in AGES.strip().splitlines():
        if not ln.strip(): continue
        sid, band, src = ln.split(" ", 2)
        assert band in BANDS, ln
        out[sid] = (band, src)
    return out

def parse():
    rows = []
    for ln in SKILLS.strip().splitlines():
        if not ln.strip() or ln.startswith("#"): continue
        p = ln.split("|")
        assert len(p) == 9, ln
        rows.append(p)
    return rows

def main():
    rows = parse()
    ids = {r[0] for r in rows}
    assert len(ids) == len(rows), "duplicate ids"
    # depth -> development stage
    pre = {r[0]: [x for x in r[5].split(",") if x] for r in rows}
    for k, v in pre.items():
        for x in v: assert x in ids, f"{k}: unknown prereq {x}"
    depth = {}
    def dep(k, stack=()):
        if k in stack: raise SystemExit("cycle: " + " -> ".join(stack + (k,)))
        if k not in depth: depth[k] = 0 if not pre[k] else 1 + max(dep(x, stack + (k,)) for x in pre[k])
        return depth[k]
    for k in pre: dep(k)
    def stage(d): return "Foundation" if d <= 2 else "Development" if d <= 5 else "Advanced"
    ages = parse_ages()
    missing = ids - set(ages)
    assert not missing, f"no age band for: {sorted(missing)}"
    bi = {k: BANDS.index(v[0]) for k, v in ages.items()}
    clash = [(k, ages[k][0], x, ages[x][0]) for k in ids for x in pre[k] if bi[x] > bi[k]]
    for k, a, x, b in sorted(clash):
        print(f"AGE CHECK: {k} ({a}) needs {x} ({b}), which is introduced later")
    with open("nodes.csv", "w", newline="") as f:
        w = csv.writer(f); w.writerow(["Id","Label","Category","Type","Paper","Tier","Description","Example","ExamQ","Age","Source","Corner"])
        for r in rows:
            w.writerow([r[0], r[1], r[2], r[3], stage(depth[r[0]]), r[4], r[6], r[7], r[8], ages[r[0]][0], ages[r[0]][1], CORNER[r[2]]])
    anc = {}
    def ancestors(k):
        if k not in anc:
            anc[k] = set(pre[k]).union(*[ancestors(x) for x in pre[k]]) if pre[k] else set()
        return anc[k]
    enc = parse_enc()
    for t, c, wt in enc:
        assert t in ids and c in ids, f"encompass: unknown id {t}/{c}"
        assert c in ancestors(t), f"encompass: {c} is not a prerequisite of {t}"
        assert 0 < wt <= 1, f"encompass weight out of range {t}:{c}"
    with open("edges.csv", "w", newline="") as f:
        w = csv.writer(f); w.writerow(["Source","Target","Relation","Weight"])
        for k, v in pre.items():
            for x in v: w.writerow([x, k, "prerequisite", ""])
        for t, c, wt in enc: w.writerow([t, c, "encompasses", wt])
    from collections import Counter
    print(len(rows), "skills,", sum(len(v) for v in pre.values()), "prerequisite edges,", len(enc), "encompassings, max depth", max(depth.values()))
    print(Counter(stage(d) for d in depth.values()))

if __name__ == "__main__":
    main()
