# Team Lead Checklist

See the task, accepted stages and current assignee for the lead of the selected Herdr space. Expand a branch to inspect individual steps. The lead updates the checklist from its task journal.

![Team Lead Checklist showing a release in review](preview.png)

## Install

Tested with Herdr App 0.1.18 on macOS. Clone the repository, then install the panel on macOS or Linux:

~~~sh
git clone https://github.com/ipyguru/herdr-teamlead-checklist.git
cd herdr-teamlead-checklist
app_dir="${HERDR_APP_HOME:-$HOME/.config/herdr-app}"
mkdir -p "$app_dir/mods"
(test ! -e "$app_dir/mods/teamlead-checklist" && cp -R mods/teamlead-checklist "$app_dir/mods/")
herdr-app check "$app_dir/mods/teamlead-checklist"
herdr-app do mod.open --name teamlead-checklist
~~~

Open **Team Lead Checklist** from the command palette to toggle the panel. To embed it permanently in a personal layout, use a block with `"content": {"mod": "teamlead-checklist"}`. The package ships its own icons.

## Connect a local space

Select the intended space. From the repository root, initialize the included sample once (requires Python 3 and a running Herdr App):

~~~sh
python3 - <<'PY'
import json, os, shutil, subprocess
from pathlib import Path
space = next(s for s in json.loads(subprocess.check_output(["herdr-app","ls"]))["spaces"] if s["active"])
assert not space.get("machine"), "Select a local space"
root = Path(os.environ.get("HERDR_APP_HOME", Path.home()/".config/herdr-app"))
dest = root/"teamlead-checklist"/space["id"]
dest.parent.mkdir(parents=True, exist_ok=True)
shutil.copytree("example", dest)  # refuses to overwrite an existing checklist
p = dest/"checklist.json"
record = json.loads(p.read_text())
record["space"] = space["id"]
p.write_text(json.dumps(record, indent=2))
print(dest)
PY
~~~

Replace the sample name in both `lead.txt` and the snapshot's `lead` field with the name of the team's lead. Each space has its own directory. The lead name is a routing check. File access is controlled by the local OS account.

## Instructions for the team lead

Keep `checklist.json` in the space directory printed above. At assignment and after each verified transition, publish the entire snapshot via a temporary file and atomic rename in that directory. Use the actual space ID, lead, task title and named groups of steps. Each step has a label, role and state. See [the complete example](example/checklist.json).

- Use `pending` before work starts, `active` while it runs, and `done` after acceptance against the task's evidence.
- Use `waiting` when progress depends on someone else. For a decision from the owner, use the reserved role `owner`. Ask the owner a specific question and append that open decision to the local `journal.md`. Include the question and exact last nonblank journal line in the step, for example:

~~~json
{"label":"Approve release window","role":"owner","state":"waiting","request":{"question":"Publish candidate R17 on Friday?","journalTail":"R17: Friday publication awaits owner confirmation."}}
~~~

After the owner replies, update the journal and snapshot. If the journal tail changes or the question is missing, the panel shows **Needs verification**. Remove the snapshot when the lead clears its task. The panel refreshes every two seconds while loaded. Remote spaces are outside this version's scope.

## Gallery

Use the repository topic **herdr-mod** on a public GitHub repository for discovery by the [Herdr Community Gallery](https://herdr.dev/gallery/?type=mods). The [recipe](RECIPE.md) describes the panel for agents installing or rebuilding it.
