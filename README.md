# EC-EIPNet

**Environment-Conditioned Embodied Preference Inference for Human-Centered Autonomous Driving**

[Project website](https://wjie24058-commits.github.io/ec-eipnet/) · [Download ZIP](https://wjie24058-commits.github.io/ec-eipnet/EC-EIPNet-site.zip) · Offline inference · CARLA closed loop · Human-in-the-loop evaluation

<!-- Publication and citation -->

[Run the demo](https://wjie24058-commits.github.io/ec-eipnet/carla.html) · [Connect sensors](https://wjie24058-commits.github.io/ec-eipnet/sensors.html) · [Reproduce the results](https://wjie24058-commits.github.io/ec-eipnet/reproduction.html) · [Paper results](https://wjie24058-commits.github.io/ec-eipnet/evidence.html) · [Software checks](https://wjie24058-commits.github.io/ec-eipnet/verification.html)

How much can passenger cues change the choice between feasible driving responses? EC-EIPNet estimates a distribution over five responses from traffic context and signals inside the cabin. A planner screens trajectories before applying the preference scores. This repository connects the model, the simulated vehicle and the passenger study.

![Framework for multimodal preference inference, supervision and three levels of validation](framework.png)

**E** denotes the vehicle state and surrounding traffic. **H** combines gaze and eye measurements (**G**), head pose (**P**) and seat pressure (**S**). The response vocabulary covers keeping course (**K**), decelerating (**D**), creating margin (**M**), avoiding left (**L**) and avoiding right (**R**). See the [coordinate convention](https://wjie24058-commits.github.io/ec-eipnet/evidence.html#directions-and-timing) before interpreting historical arrays.

## Start here

[Browse all 313 project files](https://wjie24058-commits.github.io/ec-eipnet/source.html) or [download the full project](https://wjie24058-commits.github.io/ec-eipnet/EC-EIPNet-site.zip). Extract the ZIP into an empty directory and run these commands from the extracted folder. The website repository hosts the guide and the packaged source. The download preserves the original research directories.

| Goal | Entry point | Required resources |
| --- | --- | --- |
| Inspect preference ranking | `python examples/demo.py` | Python and NumPy |
| Test the architecture on generated tensors | `python examples/forward.py` | Python 3.11 and PyTorch |
| Drive Town04 with a keyboard | `python -m demo --port 2000` | Dedicated CARLA server, matching client, NumPy, pygame |
| Browse the native configurations | `python -m demo.scenario --list` | Client environment, bundled catalog |
| Run a native scenario | `python -m demo.scenario --case 1 --output work/case01` | [ScenarioRunner and UE setup](https://wjie24058-commits.github.io/ec-eipnet/carla.html#native-scenariorunner) |
| Read a local sensor stream | `python -m demo --sensor-port 48900` | [A compatible local publisher](https://wjie24058-commits.github.io/ec-eipnet/sensors.html) |
| Audit frozen predictions and study logs | [Verification commands](https://wjie24058-commits.github.io/ec-eipnet/reproduction.html) | Authorized local archive |

The standalone keyboard client works without study data. Its default road prior and procedural cabin profile are demonstration inputs. Use the [optional private refit](https://wjie24058-commits.github.io/ec-eipnet/carla.html#optional-v5-inference) to enable learned scores. All examples target simulation only.

## 1 · Offline inference

**Passing a stopped fire engine.** This training replay shows how gaze, head motion and seat pressure evolve alongside the five preference scores and the driver's recorded response.

![Offline demonstration with synchronized gaze, pressure and preference scores](offline.gif)

[Table 3 · Model comparison](https://wjie24058-commits.github.io/ec-eipnet/evidence.html#table-3) · [Figures 5–8 · Offline inference](https://wjie24058-commits.github.io/ec-eipnet/evidence.html#figure-5)

## 2 · Closed-loop response

**Following a lead vehicle on a bend.** Watch the two camera views as the environment-only and replay-assisted controllers choose different responses. The synchronized traces show the paired run in Figure 11.

![Paired Town04 demonstration with camera views and the vehicle response from Figure 11](closed-loop.gif)

[Table 2 · Scenario design](https://wjie24058-commits.github.io/ec-eipnet/evidence.html#table-2) · [Figures 9–12 · CARLA evaluation](https://wjie24058-commits.github.io/ec-eipnet/evidence.html#figure-9)

## 3 · Human-in-the-loop evaluation

**Two lead vehicles.** The passenger interface shows gaze on the road, head pose and seat pressure. The right panel distinguishes the inferred preference from the action selected by the planner.

![Passenger interface demonstration showing gaze, seat pressure, selected path and vehicle control](in-the-loop.gif)

[Figure 13 · Passenger study](https://wjie24058-commits.github.io/ec-eipnet/evidence.html#figure-13) · [Study analysis code](https://wjie24058-commits.github.io/ec-eipnet/source.html#research/human/analysis/stats14.py)

## Source directories

[Browse the source online](https://wjie24058-commits.github.io/ec-eipnet/source.html) · [Download the complete project](https://wjie24058-commits.github.io/ec-eipnet/EC-EIPNet-site.zip)

| Directory | Contents |
| --- | --- |
| [demo](https://wjie24058-commits.github.io/ec-eipnet/source.html#demo) | English keyboard client, original proxy fusion, MPC, native runner client and local sensor bridge |
| [examples](https://wjie24058-commits.github.io/ec-eipnet/source.html#examples) | Small ranking, metric and architecture checks |
| [research](https://wjie24058-commits.github.io/ec-eipnet/source.html#research) | Study sources, organized by their original computation dependencies |
| [scripts](https://wjie24058-commits.github.io/ec-eipnet/source.html#scripts) | Training sequence, private replays, verification, plotting and GIF export |
| [figures](https://wjie24058-commits.github.io/ec-eipnet/source.html#figures) | Original manuscript extracts for Tables 2–3 and Figures 5–13 |
| [assets](https://wjie24058-commits.github.io/ec-eipnet/source.html#assets) | Framework and three short dashboard loops |
| [docs](https://wjie24058-commits.github.io/ec-eipnet/source.html#docs) | Deployment, sensor formats, paper results and reproduction instructions |

The SHA-256 digest of the full project ZIP is `3e3de1c57c07157ae3351f1c1e62412a490bbbbe66a5b09955e5ca903eb07d62`.

## Access and attribution

The dataset remains private. Raw recordings, participant tables, model checkpoints, reference profiles, retrieval banks, camera networks, CARLA binaries and the manuscript are excluded. The preview includes short demonstration clips, selected manuscript figures and tables, and aggregate references for verification. The documentation follows the demonstration-first organization of [DMW](https://github.com/tasl-lab/DMW). Its software and data are separate projects.

The authors retain their rights to the project. This snapshot grants no additional redistribution license. Review the [distribution notes](https://wjie24058-commits.github.io/ec-eipnet/reproduction.html#distribution) before sharing any part of the project.
