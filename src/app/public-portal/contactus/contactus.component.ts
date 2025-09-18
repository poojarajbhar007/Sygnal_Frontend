import { Component, OnInit } from '@angular/core';
import { Validators } from '@angular/forms';
import { UntypedFormControl } from '@angular/forms';
import { UntypedFormGroup } from '@angular/forms';
import { Router } from '@angular/router';
import { OnExecuteData, OnExecuteErrorData, ReCaptchaV3Service } from 'ng-recaptcha';
import { Subscription } from 'rxjs';
import { finalize } from 'rxjs/operators';
import * as _ from 'underscore';
import { DataService } from '../../../shared/services/global/data.service';
import { FormHandlerService } from '../../../shared/services/global/form-handler.service';
import { NotificationHandlerService } from '../../../shared/services/global/notification.service';
import { UILoaderService } from '../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../shared/utilities/configuration';

@Component({
    selector: 'contactus',
    templateUrl: './contactus.component.html',
    styleUrls: ['./contactus.component.scss']
})
export class ContactUsComponent implements OnInit {

    public sidenavMode: string = 'side';
    public sidenavOpened: boolean = true;
    public hamburgerMenuOpened: boolean = false;
    public languageFile: any;

    public userForm: UntypedFormGroup;
    private formControlNames = ['firstName', 'lastName', 'email', 'phone', 'company', 'questions'];
    private authServerUrl: string;

    private allExecutionsSubscription: Subscription;
    private allExecutionErrorsSubscription: Subscription;
    private singleExecutionSubscription: Subscription;

    public recentToken = "";
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    public recentError?: { error: any };
    public readonly executionLog: Array<OnExecuteData | OnExecuteErrorData> = [];

    constructor(private router: Router, private configs: Configuration, private blockUIService: UILoaderService, private dataService: DataService, private notificationService: NotificationHandlerService, private formsHandler: FormHandlerService, private recaptchaV3Service: ReCaptchaV3Service) {
        this.authServerUrl = configs.authServerAPIURL;
        this.languageFile = configs.languageFileObject;
    }

    ngOnInit(): void {
        this.intializeComponents();
    }

    intializeComponents() {

        this.userForm = new UntypedFormGroup({});

        _.each(
          this.formControlNames,
          function (controlName, i) {
            if (controlName === "email")
              this.userForm.addControl(
                controlName,
                new UntypedFormControl(null, [Validators.required, Validators.email])
              );
            else
              this.userForm.addControl(
                controlName,
                new UntypedFormControl(null, [Validators.required])
              );
          },
          this
        );
        
    }

    saveHandler() {
        if (this.userForm.valid) {

            const url: string = this.configs.authEmailController + 'ContactUs';
            this.blockUIService.startBlockUILoader();
            const params = {
                firstName: this.userForm.controls.firstName.value,
                lastName: this.userForm.controls.lastName.value,
                email: this.userForm.controls.email.value,
                phone: (this.userForm.controls.phone.value).toString(),
                company: this.userForm.controls.company.value,
                questions: this.userForm.controls.questions.value
            };
            this.dataService
                .getAllByPost(url, params, this.authServerUrl)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe((data: any) => {
                    if (data !== null && data) {
                        if(!(data.errors)) {
                            this.router.navigate(['../public/successcontactus']);
                        } else {
                            this.notificationService.error(this.languageFile.default.App.PublicSite.ContactUs.FormErrorMsg);
                            //Error sending the request
                        }
                    }
                    else {
                        this.notificationService.error(data.loginValidationMessage);
                    }

                }, error => () => {
                    this.notificationService.error(this.languageFile.default.App.PublicSite.ContactUs.FormErrorMsg);
                    this.blockUIService.stopBlockUILoader();

                });
        } else {
            this.formsHandler.formValidation(this.userForm);
        }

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
                    if(token && token !== "") {
                        this.saveHandler();
                    } else {
                        this.notificationService.error(this.languageFile.default.App.PublicSite.ContactUs.FormErrorMsg);
                    }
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