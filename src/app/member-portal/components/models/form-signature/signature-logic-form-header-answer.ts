import { FormHeaderAnswerUserComponent } from './form-answer-user-component';

export class SignatureLogicFormHeaderAnswer {
    public hccTFormHeaderAnswerId: number;
    public isSignatureCompleted: boolean;
    public isFollowOrder: boolean;
    public isSignatureAssigned: boolean;
    public formHeaderAnswerUserSectionComponents: Array<FormHeaderAnswerUserComponent> = new Array<FormHeaderAnswerUserComponent>();
}