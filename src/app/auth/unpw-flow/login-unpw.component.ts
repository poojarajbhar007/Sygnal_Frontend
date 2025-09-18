import { Component, OnInit } from '@angular/core';
import { UntypedFormGroup, UntypedFormControl, Validators } from '@angular/forms';
import { RegX } from '../../../shared/utilities/regex.common';
import { FormHandlerService } from '../../../shared/services/global/form-handler.service';
import { ActivatedRoute, Router } from '@angular/router';
import { DataService } from '../../../shared/services/global/data.service';
import { Configuration } from '../../../shared/utilities/configuration';
import { AuthTokenHandlerService } from '../../../shared/services/global/authenciation-token-handler';
import { UILoaderService } from '../../../shared/services/global/ui-loader.service';
import { NotificationHandlerService } from '../../../shared/services/global/notification.service';
import { finalize } from 'rxjs/operators';
import { StorageUserDetailsHandlerService } from '../../../shared/services/global/storageuserdetailshandler';
import { OnExecuteData, OnExecuteErrorData, ReCaptchaV3Service } from 'ng-recaptcha';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-login-username-password-flow',
    templateUrl: './login-unpw.component.html',
    styleUrls: ['./login-unpw.component.scss']
})
export class UserNamePasswordFlowComponent implements OnInit {

    public parentForm: UntypedFormGroup;
    private authServerUrl: string;
    version: string = '1.0.0';
    hide = true;
    isForceFulUpdate: boolean = false;

    private allExecutionsSubscription: Subscription;
    private allExecutionErrorsSubscription: Subscription;
    private singleExecutionSubscription: Subscription;

    public recentToken = "";
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    public recentError?: { error: any };
    public readonly executionLog: Array<OnExecuteData | OnExecuteErrorData> = [];

    constructor(
        private formsHandler: FormHandlerService,
        public router: Router,
        private dataService: DataService,
        private configs: Configuration,
        private notificationService: NotificationHandlerService,
        private authTokenService: AuthTokenHandlerService,
        private blockUIService: UILoaderService,
        private userDetailsService: StorageUserDetailsHandlerService,
        private route: ActivatedRoute,
        private recaptchaV3Service: ReCaptchaV3Service

    ) {
        this.authServerUrl = configs.authServerAPIURL;
        this.getVersion();
    }

    ngOnInit(): void {

        this.buildFormControls();
        this.readParamData();
    }

    buildFormControls() {

        this.parentForm = new UntypedFormGroup({
            'username': new UntypedFormControl('', [Validators.required, Validators.pattern(RegX.EMAIL_REGEX)]),
            'password': new UntypedFormControl('', [Validators.required])
        });
    }

    signin() {

        this.executeAction('login');

        if (this.parentForm.valid) {

            const url: string = this.configs.authAccountController + 'ValidateUser';
            const formControlData = this.parentForm.getRawValue();
            formControlData['IsUserValidationRequest'] = true;

            this.blockUIService.startBlockUILoader();

            this.dataService
                .getAllByPost(url, formControlData, this.authServerUrl)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe((data: any) => {
                    if (data !== null) {

                        if (data.isUserValidated) {
                            //login logics to be added
                            this.authTokenService.setTokens(data);
                            if (this.authTokenService.isMfaActiveForUser()) {
                                if (!this.authTokenService.isMfaConfigured()) {
                                    if (this.authTokenService.isReminderSent()) {
                                        this.router.navigate(['/auth/company-login']);
                                    }
                                    else {
                                        this.router.navigate(['/auth/mfa-setup']);
                                    }
                                }
                                else if (this.authTokenService.isMfaConfigured()) {
                                    this.router.navigate(['/auth/mfa-validation']);
                                }
                            }
                            else if (!this.authTokenService.isOTPEnabled()) {
                                //checks if Super Admin
                                const isSuperAdmin: boolean = this.userDetailsService.isSuperAdmin();
                                if (isSuperAdmin) { this.router.navigate(['/admin']); }
                                else { this.router.navigate(['/auth/company-login']); }
                            }
                            else { this.router.navigate(['auth/login-otp']); }
                        }
                        else {
                            //error messages here
                            this.notificationService.error(data.loginValidationMessage);
                        }
                    }

                }, error => () => {
                    this.blockUIService.stopBlockUILoader();

                });


        }
        else {
            this.formsHandler.formValidation(this.parentForm);
        }

    }

    readParamData() {

        this.route.params.subscribe(params => {
            this.isForceFulUpdate = params['isForcedLogOut'];

        })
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

    public getVersion() {
        const url: string = this.configs.authVersionController;
        this.blockUIService.startBlockUILoader();
        this.dataService
            .getAllByGet(url, {}, this.authServerUrl)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe((data: any) => {
                if (data !== null) {
                    if (!data.isError) { this.version = data.returnObject; }
                    else { this.notificationService.error(data.loginValidationMessage); }
                }

            }, error => () => { this.blockUIService.stopBlockUILoader(); });
    }
}
