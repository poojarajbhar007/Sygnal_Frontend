import { FormHeaderViewAction } from "./form-header-view-action";

export class FormHeaderView {
    statusId: number;
    status: string;
    statusDescription: string;
    isFormCanEdit: boolean;
    isShowFormStatus: boolean;
    formHeaderViewActions = new Array<FormHeaderViewAction>();
}