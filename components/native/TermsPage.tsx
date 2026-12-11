import { LegalPage } from "../site/LegalPage";
import type { NativeRouteProps } from "./registry";

export default function TermsPage(props: NativeRouteProps) {
  return <LegalPage {...props} />;
}
