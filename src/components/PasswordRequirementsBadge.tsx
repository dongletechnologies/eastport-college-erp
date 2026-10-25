import React from "react";
import { CheckCircle2, Circle, AlertCircle } from "lucide-react";
import { getPasswordRuleItems, validateCustomPassword, MIN_PASSWORD_LENGTH } from "../lib/passwordPolicy";

interface PasswordRequirementsBadgeProps {
  password: string;
  confirmPassword?: string;
  showMatchRule?: boolean;
  className?: string;
  theme?: "dark" | "light";
}

export const PasswordRequirementsBadge: React.FC<PasswordRequirementsBadgeProps> = ({
  password,
  confirmPassword,
  showMatchRule = true,
  className = "",
  theme = "dark"
}) => {
  const rules = getPasswordRuleItems(password, showMatchRule ? confirmPassword : undefined);
  const validation = validateCustomPassword(password);
  const allMet = validation.isValid && (confirmPassword === undefined || password === confirmPassword);

  const isDark = theme === "dark";

  return (
    <div
      className={`rounded-xl p-3 border transition-all text-xs space-y-2 ${
        isDark
          ? "bg-slate-950/80 border-slate-800 text-slate-300"
          : "bg-slate-50 border-slate-200 text-slate-700"
      } ${className}`}
    >
      <div className="flex items-center justify-between">
        <span className={`text-[10px] font-bold uppercase tracking-wider ${isDark ? "text-slate-400" : "text-slate-500"}`}>
          Password Security Requirements
        </span>
        {password && (
          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
              allMet
                ? isDark
                  ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                  : "bg-emerald-100 text-emerald-800"
                : isDark
                ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                : "bg-amber-100 text-amber-800"
            }`}
          >
            {allMet ? "Strong & Ready" : "Requirements Incomplete"}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
        {rules.map((rule) => (
          <div
            key={rule.id}
            className={`flex items-center gap-1.5 text-[11px] transition-colors ${
              rule.met
                ? isDark
                  ? "text-emerald-400 font-medium"
                  : "text-emerald-700 font-medium"
                : isDark
                ? "text-slate-500"
                : "text-slate-400"
            }`}
          >
            {rule.met ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            ) : (
              <Circle className="w-3.5 h-3.5 text-slate-500/60 shrink-0" />
            )}
            <span>{rule.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
