import React from "react";
import {
  Shield,
  GraduationCap,
  Building,
  UserCheck,
  Award,
  Wallet,
  BookOpen,
  Package,
  Bus,
  Bed,
  Stethoscope,
  Phone,
  ShieldAlert,
  Search,
  Users,
  User,
  FileText,
  Wrench
} from "lucide-react";
import { UserRole } from "../types";

interface RoleIconProps {
  role: UserRole | string;
  className?: string;
}

export function RoleIcon({ role, className = "w-3.5 h-3.5 text-slate-700" }: RoleIconProps) {
  switch (role) {
    case UserRole.SUPER_ADMIN:
      return <Shield className={className} />;
    case UserRole.SYSTEM_DEVELOPER:
    case "System Developer":
    case "Developer":
      return <Wrench className={className} />;
    case UserRole.ADMIN:
      return <Building className={className} />;
    case UserRole.PRINCIPAL:
    case UserRole.DEPUTY_PRINCIPAL:
      return <GraduationCap className={className} />;
    case UserRole.ACADEMIC_DEAN:
      return <Award className={className} />;
    case UserRole.ACCOUNTANT:
      return <Wallet className={className} />;
    case UserRole.TEACHER:
    case UserRole.CLASS_TEACHER:
      return <FileText className={className} />;
    case UserRole.LIBRARIAN:
      return <BookOpen className={className} />;
    case UserRole.INVENTORY_OFFICER:
      return <Package className={className} />;
    case UserRole.TRANSPORT_MANAGER:
      return <Bus className={className} />;
    case UserRole.HOSTEL_WARDEN:
      return <Bed className={className} />;
    case UserRole.NURSE:
      return <Stethoscope className={className} />;
    case UserRole.RECEPTIONIST:
      return <Phone className={className} />;
    case UserRole.SECURITY_GUARD:
      return <ShieldAlert className={className} />;
    case UserRole.SYSTEM_AUDITOR:
      return <Search className={className} />;
    case UserRole.PARENT:
      return <Users className={className} />;
    case UserRole.STUDENT:
      return <UserCheck className={className} />;
    default:
      return <User className={className} />;
  }
}
