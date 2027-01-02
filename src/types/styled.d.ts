import "styled-components";
import type { theme } from "@/styles/theme";

type AppTheme = typeof theme;

declare module "styled-components" {
  // Module augmentation intentionally extends the existing theme interface.
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  export interface DefaultTheme extends AppTheme {}
}
