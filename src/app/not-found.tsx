import Link from "next/link";
import { StateView } from "@/components/StateView";

export default function NotFound() {
  return (
    <StateView
      kind="empty"
      title="없는 페이지예요"
      action={
        <Link href="/" className="tap flex items-center rounded-xl bg-basalt px-5 text-sm font-bold text-white">
          도감으로 가기
        </Link>
      }
    />
  );
}
