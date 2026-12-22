import { AlertTriangle, Check, X } from "lucide-react";
import { useState } from "react";

export function DeleteConversationDialog({ onCancel, onConfirm }: { onCancel: () => void; onConfirm: (deleteAssets: boolean) => void }) {
  const [deleteAssets, setDeleteAssets] = useState(false);
  return <div className="delete-overlay" onClick={onCancel}><section className="delete-dialog" onClick={(event) => event.stopPropagation()}><button className="delete-dialog-close" onClick={onCancel}><X size={17} /></button><div className="delete-icon"><AlertTriangle size={20} /></div><h2>Delete this conversation?</h2><p>This action cannot be undone. Your conversation messages will be removed permanently.</p><label className="delete-assets-option"><input type="checkbox" checked={deleteAssets} onChange={(event) => setDeleteAssets(event.target.checked)} /><span><strong>Also delete generated images</strong><small>Remove related images from Gallery and project gallery.</small></span>{deleteAssets && <Check size={15} />}</label><div className="delete-dialog-actions"><button onClick={onCancel}>Cancel</button><button className="delete-confirm" onClick={() => onConfirm(deleteAssets)}>Delete conversation</button></div></section></div>;
}
