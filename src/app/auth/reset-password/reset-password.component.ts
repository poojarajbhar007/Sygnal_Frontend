import { Component, OnInit } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { RegX } from '../../../shared/utilities/regex.common';
import { Configuration } from '../../../shared/utilities/configuration';
import { UILoaderService } from '../../../shared/services/global/ui-loader.service';
import { DataService } from '../../../shared/services/global/data.service';
import { finalize } from 'rxjs/operators';
import { FormHandlerService } from '../../../shared/services/global/form-handler.service';
import { NotificationHandlerService } from '../../../shared/services/global/notification.service';
import { Router } from '@angular/router';
import { OnExecuteData, OnExecuteErrorData, ReCaptchaV3Service } from 'ng-recaptcha';
import { Subscription } from 'rxjs';


@Component({
    selector: 'app-reset-password',
    templateUrl: './reset-password.component.html',
    styleUrls: ['./reset-password.component.scss']
})
export class ResetPasswordComponent implements OnInit {
    public resetForm: UntypedFormGroup;
    private authServerUrl: string;
    private languageFileObject: any;
    private allExecutionsSubscription: Subscription;
    private allExecutionErrorsSubscription: Subscription;
    private singleExecutionSubscription: Subscription;

    public recentToken = "";
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    public recentError?: { error: any };
    public readonly executionLog: Array<OnExecuteData | OnExecuteErrorData> = [];

    constructor(private configs: Configuration
        , private blockUIService: UILoaderService
        , private dataService: DataService
        , private formsHandler: FormHandlerService
        , private notificationService: NotificationHandlerService
        , public router: Router
        , private recaptchaV3Service: ReCaptchaV3Service) {
       
        this.authServerUrl = configs.authServerAPIURL;
        this.languageFileObject = this.configs.languageFileObject;
    }

    ngOnInit(): void {
        this.buildFormControls();
    }


    buildFormControls() {
        this.resetForm = new UntypedFormGroup({
            'email': new UntypedFormControl('', [Validators.required, Validators.pattern(RegX.EMAIL_REGEX)])
        });
    }

    resetPassword() {

        this.executeAction('resetpassword');

        if (this.resetForm.valid) {
            const url: string = this.configs.authAccountController + 'ResetPassword';
            const formControlData = this.resetForm.getRawValue();

            this.blockUIService.startBlockUILoader();
            this.dataService
                .getAllByPost(url, formControlData, this.authServerUrl)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe((data: any) => {
                    if (data !== null) {
                        if (data.isError) {
                            //error messages here
                            this.notificationService.error(data.messages[0].description);
                            this.blockUIService.stopBlockUILoader();
                        }
                        else {

                            this.router.navigate(['/auth/login']);
                            this.notificationService.sucess({ customDisplayMsg: this.languageFileObject.default.Shared.ToastrMessages.Message.PasswordResetSendIfValidEmail, title: this.languageFileObject.default.Shared.ToastrMessages.Title.Success });
                        }
                    }
                }, error => () => {
                    this.blockUIService.stopBlockUILoader();

                });
        }
        else {
            this.formsHandler.formValidation(this.resetForm);
        }
    }

    cancel() {
        this.router.navigate(['/auth/login']);
    }

    public executeAction(action: string): void {
        if (this.singleExecutionSubscription) {
            this.singleExecutionSubscription.unsubscribe();
        }
        this.singleExecutionSubscription = this.recaptchaV3Service
            .execute(action)
            .subscribe(
                (token) => {
                    this.recentToken = token;
                    this.recentError = undefined;
                },
                (error) => {
                    this.recentToken = "";
                    /// eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
                    this.recentError = { error };
                }
            );
    }

    public ngOnDestroy(): void {
        if (this.allExecutionsSubscription) {
            this.allExecutionsSubscription.unsubscribe();
        }
        if (this.allExecutionErrorsSubscription) {
            this.allExecutionErrorsSubscription.unsubscribe();
        }
        if (this.singleExecutionSubscription) {
            this.singleExecutionSubscription.unsubscribe();
        }
    }
}
