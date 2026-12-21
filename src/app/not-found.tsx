import Link from "next/link";
import { StateView } from "@/components/StateView";
import { buttonClass } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <StateView
      kind="empty"
      title="없는 페이지예요"
      action={
        <Link href="/" className={buttonClass("primary")}>
          도감으로 가기
        </Link>
      }
    />
  );
}
