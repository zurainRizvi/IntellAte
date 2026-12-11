import { Check, Mail, MessageCircle } from "lucide-react";

const options = [
  { value: "whatsapp", label: "WhatsApp", hint: "Quickest reply", Icon: MessageCircle },
  { value: "email", label: "Email", hint: "Detailed reply", Icon: Mail },
] as const;

/** "Preferred follow-up": two selectable cards. Native radios underneath, so keyboard and forms work as before. */
export function FollowUpChoice() {
  return (
    <fieldset className="field follow-up">
      <legend>Preferred follow-up</legend>
      <div className="choice-cards">
        {options.map(({ value, label, hint, Icon }, i) => (
          <label key={value} className="choice-card">
            <input type="radio" name="preferredChannel" value={value} defaultChecked={i === 0} className="choice-input" />
            <span className="choice-icon" aria-hidden="true">
              <Icon size={18} />
            </span>
            <span className="choice-text">
              <span className="choice-label">{label}</span>
              <span className="choice-hint">{hint}</span>
            </span>
            <span className="choice-tick" aria-hidden="true">
              <Check size={13} strokeWidth={3} />
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
