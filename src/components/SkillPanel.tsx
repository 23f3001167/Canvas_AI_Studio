import { ArrowRight, X } from "lucide-react";
import { SKILLS } from "../lib/catalog";
import type { Skill } from "../types";

export function SkillPanel({ onUse, onClose }: { onUse: (skill: Skill) => void; onClose: () => void }) {
  return <div className="skill-drawer"><div className="drawer-head"><div><p className="eyebrow">Saved workflows</p><h2>Creative skills</h2></div><button onClick={onClose}><X size={18} /></button></div><p className="drawer-copy">Start with a repeatable creative direction. You can edit the prompt before running it.</p><div className="skill-grid">{SKILLS.map((skill) => <button key={skill.id} className={`skill-card ${skill.color}`} onClick={() => onUse(skill)}><div className="skill-icon">{skill.icon}</div><strong>{skill.name}</strong><span>{skill.description}</span><ArrowRight size={15} /></button>)}</div></div>;
}
