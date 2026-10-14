import { X } from "lucide-react";
import type { FC, ReactElement, ReactNode } from "react";
import { useEscape, useFocusOnOpen } from "../../hooks/use-keyboard";
import { COMMON_MESSAGE } from "../../messages/common/message";
import { BUTTON_VARIANT, Button } from "./button";
import { cn } from "./cn";

export type TDialogProps = {
	open: boolean;
	title: string;
	onClose: () => void;
	children: ReactNode;
	footer?: ReactNode;
	wide?: boolean;
};

export const Dialog: FC<TDialogProps> = (props): ReactElement | null => {
	const panel = useFocusOnOpen<HTMLDivElement>(props.open);
	useEscape(props.open, props.onClose);
	return props.open ? (
		<div className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--lge-overlay)] p-4 sm:items-center">
			<div
				ref={panel}
				role="dialog"
				aria-modal="true"
				aria-label={props.title}
				tabIndex={-1}
				className={cn(
					"max-h-[90vh] w-full overflow-y-auto rounded-lg border border-line bg-panel-raised shadow-pop focus:outline-none",
					props.wide ? "max-w-2xl" : "max-w-lg",
				)}
			>
				<header className="flex items-center justify-between border-b border-line px-4 py-3">
					<h2 className="text-sm font-semibold text-ink">{props.title}</h2>
					<Button variant={BUTTON_VARIANT.GHOST} aria-label={COMMON_MESSAGE.CLOSE} onClick={props.onClose}>
						<X size={16} aria-hidden />
					</Button>
				</header>
				<div className="px-4 py-4">{props.children}</div>
				{props.footer === undefined ? null : (
					<footer className="flex flex-wrap justify-end gap-2 border-t border-line px-4 py-3">
						{props.footer}
					</footer>
				)}
			</div>
		</div>
	) : null;
};
