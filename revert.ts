import { execSync } from "child_process";
import fs from "fs";

try {
  execSync("git checkout src/components/ModuleViewsController.tsx");
  console.log("Successfully reverted src/components/ModuleViewsController.tsx using Git!");
} catch (error: any) {
  console.error("Git checkout failed:", error.message || error);
}
