import type { FC, ReactElement } from "react";
import { Link } from "react-router";
import { Panel } from "../../components/ui/panel";
import { EmptyState } from "../../components/ui/states";
import { COMMON_MESSAGE } from "../../messages/common/message";
import { ROUTE } from "../../shared/routes";

export const NotFoundPage: FC = (): ReactElement => (
	<Panel>
		<EmptyState title={COMMON_MESSAGE.NOT_FOUND_TITLE} body={COMMON_MESSAGE.NOT_FOUND_BODY} />
		<p className="pb-6 text-center">
			<Link to={ROUTE.OVERVIEW} className="text-xs font-medium text-ink underline underline-offset-2">
				{COMMON_MESSAGE.BACK_HOME}
			</Link>
		</p>
	</Panel>
);
