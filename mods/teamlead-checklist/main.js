import {View, div, svg} from "gpui-kit";
import {h_flex, v_flex} from "gpui-base";
import {spaces, theme, appHome, readTextFile} from "herdr";

const icon = (name, color, size = 13) => svg("mods/teamlead-checklist/icons/" + name + ".svg").size(size).flex_none().text_color(color);
const small = (value, color) => div().text_size(11).text_color(color).child(value);
const stop = (_e, cx) => cx.stop_propagation();
const motion = {duration: 190, easing: "ease-out"};

export default class Checklist extends View {
  init(cxProps, cx) {
    this.expanded = {};
    this.refresh(cx);
    cx.timer.every(2000, c => this.refresh(c));
  }

  refresh(cx) {
    const id = spaces().find(s => s.active && !s.machine)?.id;
    if (!id || !/^[a-zA-Z0-9_-]+$/.test(id) || this.pending) return;
    const directory = appHome() + "/teamlead-checklist/" + id;
    this.pending = id;
    cx.spawn(async c => {
      let record = null, error = false, lead = "";
      try {
        lead = (await readTextFile(directory + "/lead.txt") || "").trim();
        const raw = lead && await readTextFile(directory + "/checklist.json");
        if (raw) {
          record = JSON.parse(raw);
          if (record.space !== id || record.lead !== lead || !record.title || !Array.isArray(record.groups) ||
              !record.groups.length || !record.groups.every(g => g.name && Array.isArray(g.steps) && g.steps.length &&
                g.steps.every(s => s.label && s.role && ["done","active","waiting","pending"].includes(s.state)))) {
            throw Error("invalid checklist");
          }
          // An old journal summary alone cannot establish an outstanding owner request.
          for (const group of record.groups) {
            for (const step of group.steps) {
              if (step.state !== "waiting" || step.role !== "owner") continue;
              const request = step.request;
              let confirmed = false;
              if (request?.question?.trim() && request?.journalTail?.trim()) {
                const journal = await readTextFile(directory + "/journal.md");
                confirmed = journal?.trimEnd().split(/\r?\n/).pop() === request.journalTail;
              }
              if (confirmed) step.label = request.question;
              else {
                step.state = "unconfirmed";
                step.role = "Needs verification";
              }
            }
          }
        }
      } catch { record = null; error = true; }
      if (this.pending === id) this.pending = null;
      if (spaces().find(s => s.active)?.id !== id) return;
      const signature = JSON.stringify([id, lead, record, error]);
      if (this.signature !== signature) {
        this.signature = signature; this.snapshot = {id, lead, record, error}; c.notify();
      }
    });
  }

  branch(group, key, t) {
    const finished = group.steps.filter(s => s.state === "done").length;
    const current = group.steps.some(s => s.state === "active" || s.state === "waiting" || s.state === "unconfirmed");
    const open = this.expanded[key] ?? current;
    const header = h_flex().id("phase-" + key).h(27).px(7).gap(7).items_center().rounded(6).cursor_pointer()
      .hover(s => s.bg(t.hover)).on_mouse_down("left", stop)
      .on_click((_e,cx) => { this.expanded[key] = !open; cx.notify(); })
      .child(icon(open ? "chevron-down" : "chevron-right", t.muted, 11))
      .child(icon(finished === group.steps.length ? "check" : "folder", finished === group.steps.length ? t.ansi2 : t.muted))
      .child(div().flex_1().text_size(13).font_medium().child(group.name))
      .child(small(finished + "/" + group.steps.length, t.muted));
    const children = v_flex().id("children-" + key).pl(27).overflow_hidden().flex_none()
      .h(open ? 25 * group.steps.length : 0).transition("height", motion);
    for (const [offset, step] of group.steps.entries()) {
      const active = step.state === "active";
      const rail = v_flex().w(14).h(25).flex_none()
        .child(div().h(13).border_l(1).border_b(1).border_color(t.border))
        .child(div().h(12).when(offset < group.steps.length - 1, e => e.border_l(1).border_color(t.border)));
      const mark = active ? icon("ring", t.working, 12).spin(950) : step.state === "waiting" ? icon("ring", t.blocked, 12) : step.state === "done" ? icon("check", t.ansi2, 12)
        : div().size(8).rounded_full().border_1().border_color(t.dim);
      children.child(h_flex().h(25).flex_none().items_center().gap(5).pr(7)
        .child(rail).child(h_flex().size(15).items_center().justify_center().child(mark))
        .child(div().flex_1().min_w(0).truncate().text_size(12).text_color(active ? t.foreground : t.muted).child(step.label))
        .child(small(step.state === "waiting" ? "Waiting · " + step.role : step.role, active ? t.working : t.muted)));
    }
    return v_flex().child(header).child(children);
  }

  render() {
    const t = theme(), space = spaces().find(s => s.active);
    const box = v_flex().size_full().min_h(0).rounded(9).border_1().border_color(t.border).bg(t.background).text_color(t.foreground);
    box.child(h_flex().h(33).flex_none().px(12).gap(7).items_center().border_b(1).border_color(t.border)
      .child(svg("mods/teamlead-checklist/list.svg").size(14).text_color(t.accent))
      .child(div().text_size(13).font_semibold().child("Team Lead Checklist"))
      .child(small(space?.name ?? "Space", t.muted)));
    const empty = text => box.child(div().p(12).text_size(12).text_color(t.muted).child(text));
    if (!space || space.machine) return empty("Select a local space.");
    const snapshot = this.snapshot;
    if (snapshot?.id !== space.id) return empty("Loading checklist…");
    if (snapshot.error) return empty("Could not read the checklist. Check its space, lead and data format.");
    if (!snapshot.lead) return empty("No lead assigned to this space.");
    const record = snapshot.record;
    if (!record) return empty("Waiting for a task from " + snapshot.lead);
    const tasks = record.groups.flatMap(g => g.steps);
    const count = tasks.filter(s => s.state === "done").length;
    const track = h_flex().h(4).gap(3);
    tasks.forEach((step) => {
      const segment = h_flex().flex_1().h(3).gap(2).rounded(2);
      if (step.state === "active") {
        for (let j = 0; j < 8; j++) segment.child(div().flex_1().h(3).rounded(1).bg(t.working));
      } else segment.bg(step.state === "done" ? t.ansi2 : step.state === "waiting" ? t.blocked : t.border);
      track.child(segment);
    });
    const body = v_flex().px(10).py(7).gap(2)
      .child(h_flex().items_center().px(3).gap(5)
        .child(div().flex_1().min_w(0).truncate().font_semibold().text_size(15).child(record.title))
        .child(small(count + " / " + tasks.length, t.muted)))
      .child(div().px(3).py(5).child(track))
      .child(small(snapshot.lead, t.muted))
      .children(record.groups.map((g,i) => this.branch(g, space.id + "/" + record.title + "/" + i, t)));
    box.child(div().id("checklist-tree").flex_1().min_h(0).overflow_y_scrollbar().child(body));
    return box;
  }
}
