import { LegalPage } from "../site/LegalPage";
import type { NativeRouteProps } from "./registry";

export default function CookiesPage(props: NativeRouteProps) {
  return <LegalPage {...props} />;
}
