import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  size?: "sm" | "md" | "lg";
  showText?: boolean;
}

export default function Logo({ 
  className, 
  size = "md", 
  showText = true 
}: LogoProps) {
  const sizeClasses = {
    sm: "h-6 w-6",
    md: "h-8 w-8", 
    lg: "h-12 w-12"
  };

  const textSizes = {
    sm: "text-sm",
    md: "text-lg",
    lg: "text-2xl"
  };

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div className={cn("bg-green-600 rounded-lg flex items-center justify-center", sizeClasses[size])}>
        <span className="text-white font-bold text-xs">K</span>
      </div>
      {showText && (
        <span className={cn("font-bold text-gray-900", textSizes[size])}>
          Kitar360
        </span>
      )}
    </div>
  );
}
