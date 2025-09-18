import { Component, OnInit } from "@angular/core";
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs/operators';
import * as _ from 'underscore';
import { DataService } from '../../../../shared/services/global/data.service';
import { FormHandlerService } from '../../../../shared/services/global/form-handler.service';
import { NotificationHandlerService } from '../../../../shared/services/global/notification.service';
import { StorageUserDetailsHandlerService } from '../../../../shared/services/global/storageuserdetailshandler';
import { UILoaderService } from '../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../shared/utilities/configuration';

@Component({
    selector: "user-changepassword-component",
    templateUrl: "./user-changepassword.component.html",
    styleUrls: ["./user-changepassword.component.scss"]
})
export class UserChangePasswordComponent implements OnInit {

    private authServerUrl: string;
    private languageFileObject: any;

    public changePasswordForm: UntypedFormGroup;

    private formControlNames = ['currentpassword', 'newpassword', 'renewpassword'];

    constructor(private route: ActivatedRoute,
        private formsHandler: FormHandlerService,
        private blockUIService: UILoaderService,
        private configs: Configuration,
        private dataService: DataService,
        private notificationService: NotificationHandlerService,
        private storageUserDeailsHandler: StorageUserDetailsHandlerService,
        private router: Router) {

        this.authServerUrl = configs.authServerAPIURL;
        this.languageFileObject = this.configs.languageFileObject;
    }

    ngOnInit() {
        this.intializeComponents();
    }

    intializeComponents() {

        this.changePasswordForm = new UntypedFormGroup({});

        _.each(this.formControlNames, function (controlName, i) {
            this.changePasswordForm.addControl(controlName, new UntypedFormControl(null, [Validators.required]));
        }, this);
    }

    saveHandler() {

        if (this.changePasswordForm.get('currentpassword').value)
            this.changePasswordForm.get('currentpassword').setValue(this.changePasswordForm.get('currentpassword').value.trim());

        if (this.changePasswordForm.get('currentpassword').value)
            this.changePasswordForm.get('newpassword').setValue(this.changePasswordForm.get('newpassword').value.trim());

        if (this.changePasswordForm.get('renewpassword').value)
            this.changePasswordForm.get('renewpassword').setValue(this.changePasswordForm.get('renewpassword').value.trim());

        if (this.changePasswordForm.valid) {

            if (this.validateBeforeSave()) {

                this.blockUIService.startBlockUILoader();

                const url: string = this.configs.userController + 'ChangePassword';

                const params: any = {
                    "userEmail": this.storageUserDeailsHandler.getLoggedInUserName(),
                    "oldPassword": this.changePasswordForm.get('currentpassword').value,
                    "newPassword": this.changePasswordForm.get('newpassword').value,
                    "createdBy": this.storageUserDeailsHandler.getLoggedInUserUniqueUserId()
                };

                this.dataService
                    .PostRequestWithBasicAuth(url, params, this.authServerUrl)
                    .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                    .subscribe((data: any) => {
                        if (data != null) {
                            if (data.isError) {
                                //error messages here
                                this.notificationService.errorMultiple(data.messages);
                                this.blockUIService.stopBlockUILoader();
                            }
                            else {
                                this.notificationService.sucess({ customDisplayMsg: this.languageFileObject.default.Shared.ToastrMessages.Message.PasswordChangedSuccessfully, title: this.languageFileObject.default.Shared.ToastrMessages.Title.Success });
                            }
                        }
                    }, error => () => {
                        this.blockUIService.stopBlockUILoader();

                    });

            }
        }
        else {
            this.formsHandler.formValidation(this.changePasswordForm);
        }
    }

    validateBeforeSave() {

        if (/\s/.test(this.changePasswordForm.get('newpassword').value || /\s/.test(this.changePasswordForm.get('renewpassword').value))) {
            this.notificationService.warning({ customDisplayMsg: this.languageFileObject.default.App.Dashboard.UserPasswordChange.PasswordIlleagleCharacterhbody, title: this.languageFileObject.default.App.Dashboard.UserPasswordChange.PasswordIlleagleCharactertitle });
            return false;
        }

        if (this.changePasswordForm.get('newpassword').value != this.changePasswordForm.get('renewpassword').value) {
            this.notificationService.warning({ customDisplayMsg: this.languageFileObject.default.App.Dashboard.UserPasswordChange.Passwordmissmatchbody, title: this.languageFileObject.default.App.Dashboard.UserPasswordChange.Passwordmissmatchtitle });;
            return false;
        }
        return true;
    }

    redirectToList() {
        this.router.navigate(['./dashboard/landing']);
    }
}
