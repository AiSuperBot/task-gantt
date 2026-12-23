// draws a work plan (laid out by workplan.ts) as a PowerPoint deck: a 16:9 slide per page, right to left, Arial. Dark text on light tints
// with outlines a shade darker, so it reads in greyscale print as well as projected
import { reportTables, summaryCaption, type ActualReport, type Outcome } from "./actual";
import { fitText, textEm } from "./workplan";
import PptxGenJS from "pptxgenjs";
import { MARK, SLIDE, WP_TEXT, type Bar, type Box, type LegendKind, type Look, type Side, type WorkPlan } from "./workplan";

type Slide = PptxGenJS.Slide;
type Line = PptxGenJS.ShapeLineProps;

// Arial on one line (the layout picks the line breaks), in the direction of the text's first letter, as Obsidian shows it: a Hebrew name right
// to left, an English one left to right. With no letter at all (a page number) left to right, so PowerPoint keeps the digits in order
function font(text: string) {
  const rtl = /^[^\p{L}]*[֐-ࣿיִ-﷿ﹰ-﻿]/u.test(text);
  return { fontFace: "Arial", wrap: false, lang: rtl ? "he-IL" : "en-US", rtlMode: rtl };
}
// PowerPoint orders a text in two directions by the language of each run, not by its letters (Win11 in a right-to-left name comes out as 11Win).
// So each stretch in the other direction, up to its last letter or digit before the text turns back, is a run of its own: as Obsidian shows it
const LTR_IN_RTL = /(\d*\p{Script=Latin}(?:[^\p{Script=Hebrew}\p{Script=Arabic}]*[\p{Script=Latin}\d])?)/u;
const RTL_IN_LTR = /([\p{Script=Hebrew}\p{Script=Arabic}](?:[^\p{Script=Latin}]*[\p{Script=Hebrew}\p{Script=Arabic}\d])?)/u;
function runs(text: string): string | { text: string; options: { lang: string; rtlMode: boolean; breakLine: boolean } }[] {
  const { rtlMode, lang } = font(text);
  const other = rtlMode ? LTR_IN_RTL : RTL_IN_LTR;
  if (!other.test(text)) return text;
  const lines = text.split("\n").map((line) => line.split(other).map((part, i) => ({ part, lang: i % 2 ? (rtlMode ? "en-US" : "he-IL") : lang })).filter((x) => x.part));
  return lines.flatMap((parts, n) => parts.map((x, i) => ({ text: x.part, options: { lang: x.lang, rtlMode, breakLine: i === parts.length - 1 && n < lines.length - 1 } })));
}
const INK = "1F2937";
const MUTED = "6B7280";
const DARK = "334155"; // people, the Gregorian months, routine work
const PALE = "E2E8F0"; // the Hebrew months
const RISK = "DC2626";
const RISK_LINE: Line = { color: RISK, width: 1.5, dashType: "dash" }; // at risk: a dashed outline, whatever the fill
const GRID = "CBD5E1";
const WHITE = "FFFFFF";

// the colour `amount` of the way from `c` to `to` (#rrggbb), as PowerPoint wants it (RRGGBB)
function mix(c: string, to: string, amount: number): string {
  const ch = (h: string, i: number) => parseInt(h.slice(1 + 2 * i, 3 + 2 * i), 16);
  return [0, 1, 2].map((i) => Math.round(ch(c, i) + (ch(to, i) - ch(c, i)) * amount).toString(16).padStart(2, "0")).join("").toUpperCase();
}

// a box's fill, outline and text colour
function style(look: Look | LegendKind, color: string): { fill: string; line: Line; ink: string } {
  switch (look) {
    case "routine":
      return { fill: DARK, line: { color: "1E293B", width: 0.75 }, ink: WHITE };
    case "unavailable":
      return { fill: "F1F5F9", line: { color: "94A3B8", width: 0.75 }, ink: "475569" };
    case "done":
      return { fill: mix(color, "#ffffff", 0.9), line: { color: mix(color, "#ffffff", 0.45), width: 0.75 }, ink: MUTED };
    case "risk":
      return { fill: WHITE, line: RISK_LINE, ink: INK };
    default:
      return { fill: mix(color, "#ffffff", 0.78), line: { color: mix(color, "#000000", 0.3), width: 0.75 }, ink: INK };
  }
}

const at = (b: Box) => ({ x: b.x, y: b.y, w: b.w, h: b.h });
const radius = (b: Box) => Math.min(0.06, b.w / 2, b.h / 2);

// external dependency: a chain link, two rings centred at (x, y), 0.17 in across
function linkIcon(s: Slide, x: number, y: number, color: string): void {
  for (const d of [-1, 1]) {
    s.addShape("roundRect", { x: x + d * 0.03 - 0.055, y: y - d * 0.03 - 0.0275, w: 0.11, h: 0.055, rectRadius: 0.0275, rotate: 315, fill: { type: "none" }, line: { color, width: 1.25 } });
  }
}

// a clipped side: a triangle 0.08 × 0.12 in pointing out of the period, its tip at x
function clipArrow(s: Slide, x: number, y: number, right: boolean, color: string): void {
  // rotated a quarter turn, the shape's width and height swap on the slide
  s.addShape("triangle", { x: (right ? x - 0.04 : x + 0.04) - 0.06, y: y - 0.04, w: 0.12, h: 0.08, rotate: right ? 90 : 270, fill: { color }, line: { type: "none" } });
}

// a name beside its box or milestone, on the slide's white so today's line and the grid pass behind it as they do behind a box
function besideText(s: Slide, l: Side, muted: boolean): void {
  s.addText(runs(l.text), { ...at(l), ...font(l.text), fill: { color: WHITE }, fontSize: l.size, color: muted ? MUTED : INK, align: l.align, valign: "middle", margin: 0 });
}

function outcomeStyle(outcome:Outcome|undefined, color:string, look:Look) {
  const s = style(outcome==="onTime" || outcome==="late" || outcome==="extra" ? "done" : look,color);
  if(outcome==="dropped") return {fill:WHITE,ink:MUTED,line:{color:"89949f",width:1,dashType:"sysDot"} as Line};
  if(outcome==="late" || outcome==="carried") return {...s,line:RISK_LINE};
  return s;
}
function drawBar(s: Slide, b: Bar): void {
  const st = outcomeStyle(b.outcome,b.color,b.look);
  s.addText(runs(b.text), {
    ...at(b),
    ...font(b.text),
    shape: "roundRect",
    rectRadius: radius(b),
    fill: { color: st.fill },
    line: !b.outcome && b.risk ? RISK_LINE : st.line,
    fontSize: b.size,
    color: st.ink,
    italic: b.look === "unavailable",
    align: "center",
    valign: "middle",
    margin: [b.padL * 72, b.padR * 72, 0, 0], // pt: left, right, bottom, top
  });
  const mid = b.y + b.h / 2;
  if (b.clipStart) clipArrow(s, b.x + b.w - 0.02, mid, true, st.ink);
  if (b.clipEnd) clipArrow(s, b.x + 0.02, mid, false, st.ink);
  // shortcut: a box too narrow for the icon goes without it (a day or two in a half-year plan)
  if (b.external && b.w >= MARK.icon + 2 * MARK.pad) linkIcon(s, b.x + b.w - MARK.pad - (b.clipStart ? MARK.clip : 0) - MARK.icon / 2, mid, st.ink);
  if (b.beside) besideText(s, b.beside, b.look === "done");
}

// the plan as a .pptx file's bytes; the caller saves them
export async function workPlanPptx(plan: WorkPlan, report?: ActualReport): Promise<ArrayBuffer> {
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";
  pptx.rtlMode = true;
  pptx.title = `${plan.title.text} · ${plan.subtitle.text}`;
  const tables = report && reportTables(report);
  if (report && tables) layTable(pptx, "ביצוע מול תכנון · סיכום", summaryCaption(report), tables.summary, tables.summary[0].map((_,i)=>i===0?2.5:10/(tables.summary[0].length-1)));
  plan.pages.forEach((page, i) => {
    const s = pptx.addSlide();
    s.addText(plan.title.text, { ...at(plan.title), ...font(plan.title.text), fontSize: plan.title.size, bold: true, color: INK, align: "right", valign: "top", margin: 0 });
    s.addText(runs(plan.subtitle.text), { ...at(plan.subtitle), ...font(plan.subtitle.text), fontSize: plan.subtitle.size, color: MUTED, align: "right", valign: "top", margin: 0 });

    for (const e of plan.legend) {
      if (e.kind === "external") {
        linkIcon(s, e.x + e.w - MARK.icon / 2, e.y + e.h / 2, INK);
        s.addText(runs(e.text), { ...at(e), w: e.w - MARK.icon, ...font(e.text), fontSize: e.size, color: INK, align: "right", valign: "middle", margin: 0 });
        continue;
      }
      const st = style(e.kind === "category" ? "plain" : e.kind, e.color);
      s.addText(runs(e.text), { ...at(e), ...font(e.text), shape: "roundRect", rectRadius: radius(e), fill: { color: st.fill }, line: st.line, fontSize: e.size, color: st.ink, italic: e.kind === "unavailable", align: "center", valign: "middle", margin: 0 });
    }

    for (const m of plan.hebMonths) s.addText(m.text, { ...at(m), ...font(m.text), shape: "roundRect", rectRadius: radius(m), fill: { color: PALE }, fontSize: m.size, bold: true, color: "1E293B", align: "center", valign: "middle", margin: 0 });
    for (const m of plan.months) s.addText(runs(m.text), { ...at(m), ...font(m.text), shape: "roundRect", rectRadius: radius(m), fill: { color: DARK }, fontSize: m.size, bold: true, color: WHITE, align: "center", valign: "middle", margin: 0 });
    const body = { y: plan.top - 0.04, h: page.bottom - plan.top + 0.04 };
    for (const x of plan.grid) s.addShape("line", { x, w: 0, ...body, line: { color: GRID, width: 0.75, dashType: "dash" } });
    // today runs behind the boxes, so it never crosses a name
    if (plan.today !== undefined) {
      s.addShape("line", { x: plan.today, w: 0, ...body, line: { color: RISK, width: 1.5 } });
      s.addText(WP_TEXT.today, { x: plan.today - 0.3, y: page.bottom + 0.03, w: 0.6, h: 0.2, ...font(WP_TEXT.today), fontSize: 9, bold: true, color: RISK, align: "center", valign: "top", margin: 0 });
    }

    page.rows.forEach((r, k) => {
      if (k) s.addShape("line", { x: r.x, y: r.y, w: r.w, h: 0, line: { color: GRID, width: 0.75, dashType: "dash" } });
      s.addText(runs(r.label.text), { ...at(r.label), ...font(r.label.text), shape: "roundRect", rectRadius: radius(r.label), fill: { color: DARK }, fontSize: r.label.size, bold: true, color: WHITE, align: "center", valign: "middle", margin: 0 });
      for (const b of r.bars) drawBar(s, b);
      for (const m of r.milestones) {
        const appearance=outcomeStyle(m.outcome,m.color,m.done?"done":"plain");
        s.addShape("diamond", { ...at(m), fill: { color: m.outcome ? appearance.fill : m.done ? mix(m.color, "#ffffff", 0.45) : mix(m.color, "#000000", 0.3) }, line: m.outcome ? appearance.line : m.risk ? RISK_LINE : { color: WHITE, width: 0.75 } });
        besideText(s, m.beside, m.done);
      }
    });
    if (plan.pages.length > 1) s.addText(`${i + 1}/${plan.pages.length}`, { x: 0.3, y: SLIDE.h - 0.45, w: 0.6, h: 0.2, ...font(""), fontSize: 9, color: MUTED, align: "left", valign: "bottom", margin: 0 });
  });
  if (report && tables) layTable(pptx,"ביצוע מול תכנון · סטיות",report.period.label,tables.deviations,[2.35,1.65,1.35,1.55,1.0,1.7,2.9]);
  // work finished in the period outside the plan: a slide only when there is some
  if (report && tables && tables.extra.length > 1) layTable(pptx, "בוצע ולא תוכנן", report.period.label, tables.extra, [5.6, 3.6, 2.0]);
  return (await pptx.write({ outputType: "arraybuffer", compression: true })) as ArrayBuffer;
}

// Each physical cell is fitted before it is sent to PowerPoint. Long reasons continue on another
// slide rather than losing their last words; the first logical column is physically on the right.
function layTable(pptx:PptxGenJS, title:string, caption:string, rows:string[][], widths:number[]):void {
  const left=(SLIDE.w-widths.reduce((sum,v)=>sum+v,0))/2, top=1.19, lineH=0.23;
  const point=11;
  // a header wraps at its own size and weight, so a long one goes over two lines rather than shrinking
  function wrap(text:string, width:number, size=point, bold=false):string[] {
    const limit=(width-0.18)*72/size;
    const lines:string[]=[]; let line="";
    for (const word of text.trim().split(/\s+/)) {
      const next=line ? line+" "+word : word;
      if(line && textEm(next,bold)>limit){lines.push(line);line="";}
      if (textEm(word,bold)>limit) {
        for(const c of word){if(line && textEm(line+c,bold)>limit){lines.push(line);line="";}line+=c;}
      } else line=line?line+" "+word:word;
    }
    lines.push(line); return lines;
  }
  let slide:Slide,y:number;
  function addRow(cells:string[][], height:number, header:boolean) {
    const values:PptxGenJS.TableCell[]=cells.map((lines,i)=>{
      const value=lines.join("\n");
      const fitted=fitText(lines.reduce((a,b)=>textEm(a)>textEm(b)?a:b,""),widths[i]-0.16,height,header?12:point,false,header);
      return {text:runs(value),options:{fontFace:"Arial",fontSize:Math.min(header?12:point,fitted.size),bold:header,
        align:"right",valign:"middle",color:header?WHITE:INK,fill:{color:header?DARK:WHITE},rtlMode:font(value).rtlMode,lang:font(value).lang}};
    });
    slide.addTable([values.reverse()],{x:left,y,w:widths.reduce((s,v)=>s+v,0),h:height,
      colW:[...widths].reverse(),rowH:height,margin:0.055,border:{color:GRID,pt:0.6},autoPage:false});
    y+=height;
  }
  function page(){
    slide=pptx.addSlide();y=top;
    slide.addText(title,{...font(title),x:0.35,y:0.23,w:12.6,h:0.48,fontSize:24,bold:true,align:"right",color:INK,margin:0});
    const cap=fitText(caption,12.6,0.4,12,true); // a long caption (no saved plan) goes over two lines
    slide.addText(runs(cap.text),{...font(caption),x:0.35,y:0.77,w:12.6,h:0.4,fontSize:cap.size,align:"right",valign:"top",color:MUTED,margin:0});
    addRow(rows[0].map((c,i)=>wrap(c,widths[i],12,true)),0.52,true);
  }
  page();
  for(const row of rows.slice(1)){
    const cells=row.map((v,i)=>wrap(v,widths[i])), n=Math.max(...cells.map(c=>c.length));
    let offset=0;
    while(offset<n){
      let room=Math.floor((7.13-y!-0.15)/lineH);
      if(room<1 || (offset===0 && n<=20 && n>room)){page();room=Math.floor((7.13-y!-0.15)/lineH);}
      const lines=Math.min(room,n-offset);
      addRow(cells.map(c=>c.slice(offset,offset+lines)),Math.max(0.39,lines*lineH+0.15),false);
      offset+=lines;
    }
  }
}
