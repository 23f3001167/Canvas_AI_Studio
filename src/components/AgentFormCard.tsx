import { Check, ShieldAlert, X } from "lucide-react";

export function AgentFormCard({ onApprove, onCancel }: { onApprove: () => void; onCancel: () => void }) {
  return <div className="agent-form-card"><div className="agent-form-icon"><ShieldAlert size={17} /></div><div className="agent-form-content"><strong>Approve image edit</strong><p>This will use your reference image and consume fal credits. Check the direction before running it.</p><div className="agent-form-actions"><button className="approve-button" onClick={onApprove}><Check size={14} /> Approve & run</button><button className="cancel-button" onClick={onCancel}><X size={14} /> Cancel</button></div></div></div>;
}
