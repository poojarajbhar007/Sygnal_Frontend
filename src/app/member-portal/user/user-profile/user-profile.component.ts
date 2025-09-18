import { Component, OnInit } from '@angular/core';
import { UntypedFormGroup, UntypedFormControl, Validators, ValidatorFn, AbstractControl } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { ConfirmationDialogComponent } from 'src/shared/components/confirmation-dialog/confirmation-dialog.component';
import { DataService } from 'src/shared/services/global/data.service';
import { FormHandlerService } from 'src/shared/services/global/form-handler.service';
import { LogoutHandlerService } from 'src/shared/services/global/logout-handler.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { StorageUserDetailsHandlerService } from 'src/shared/services/global/storageuserdetailshandler';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import * as _ from 'underscore';
import { UserProfileManageComponent } from '../user-profile-manage/user-profile-manage.component';
import { ReferenceDataTypes, IReferenceData } from 'src/shared/models/reference-data.model';

@Component({
  selector: 'app-user-profile',
  templateUrl: './user-profile.component.html',
  styleUrls: ['./user-profile.component.scss']
})
export class UserProfileComponent implements OnInit {

  private authServerUrl: string;
  private languageFileObject: any;
  public currentUser: any;
  public isPasswordChangeExpanded: boolean = false;
  public isExpansionPanelDisbaled: boolean = true;
  public imageUrl = "../../../../assets/images/default-user-profile.png";
  public roleList;
  public subsidiaryList;
  public selectedRoles = [];
  public showCurrentPswd: boolean = false;
  public showNewPswd: boolean = false;
  public showConfirmPswd: boolean = false;
  public passwordPolicy: any[] = [];
  public criteriaMet: any[] = [];

  public changeNameFormGroup: UntypedFormGroup;
  public changeEmailFormGroup: UntypedFormGroup;
  public changePasswordFormGroup: UntypedFormGroup;

  private changeNameFormControlNames = ['firstName', 'lastName'];
  private changeEmailFormControlNames = ['email'];
  private changePasswordFormControlNames = ['currentpassword', 'newpassword', 'renewpassword'];
  public is2FaConfigured = false;
  public is2FaEnabled = false;
  public isMfaNotEnabled = false;
  public isLoaded = false;
  public isMfaConfigEnabled: boolean;

  constructor(private route: ActivatedRoute,
    private formsHandler: FormHandlerService,
    private blockUIService: UILoaderService,
    private configs: Configuration,
    private dataService: DataService,
    private notificationService: NotificationHandlerService,
    private storageUserDeailsHandler: StorageUserDetailsHandlerService,
    private logoutService: LogoutHandlerService,
    private router: Router,
    private confirmationDialog: MatDialog,
    private dialog: MatDialog) {
    this.authServerUrl = configs.authServerAPIURL;
    this.languageFileObject = this.configs.languageFileObject;
    this.roleList = _.where(this.route.snapshot.data['referenceData']['returnObject'], { typeId: ReferenceDataTypes.ROLES }) as IReferenceData[];
    this.subsidiaryList = _.where(this.route.snapshot.data['referenceData']['returnObject'], { typeId: ReferenceDataTypes.SUBSIDIARIES }) as IReferenceData[];
  }

  ngOnInit() {
    this.initializeFormControls();
    this.getPasswordPolicy();
    this.getUser();
    this.isMfaConfigEnabled = this.configs.isMfaConfigEnabled;
    if (this.isMfaConfigEnabled) {
      this.getMfaStatus();
    }
  }

  initializeFormControls() {

    this.changeNameFormGroup = new UntypedFormGroup({});
    this.changeEmailFormGroup = new UntypedFormGroup({});
    this.changePasswordFormGroup = new UntypedFormGroup({});

    _.each(this.changeNameFormControlNames, function (controlName, i) {
      this.changeNameFormGroup.addControl(controlName, new UntypedFormControl(null, [Validators.required]));
    }, this);
    _.each(this.changeEmailFormControlNames, function (controlName, i) {
      this.changeEmailFormGroup.addControl(controlName, new UntypedFormControl(null, [Validators.required]));
    }, this);
    _.each(this.changePasswordFormControlNames, function (controlName, i) {
      this.changePasswordFormGroup.addControl(controlName, new UntypedFormControl(null, [Validators.required]));
    }, this);
  }

  getUser() {
    this.blockUIService.startBlockUILoader();
    const url = this.configs.userController + 'FindLocalUserByUniqueId';
    var params: any = {
      UniqueId: this.storageUserDeailsHandler.getLoggedInUserUniqueUserId()
    };

    this.dataService.getAllByPost<any>(url, params)
      .pipe(
        finalize(() => this.blockUIService.stopBlockUILoader())
      )
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {

            if (!_.isEmpty(data.returnObject)) {

              this.currentUser = data.returnObject;
              this.bindSavedValues(data.returnObject);
              data.returnObject.assingedRoles.forEach(element => {
                let role = this.roleList.find(val => Number(val.value) === element);
                if (role) {
                  this.selectedRoles.push(role);
                }
              });
              data.returnObject.logoURL ? this.imageUrl = data.returnObject?.logoURL : null;
            }
          }
        }
      },
        error => () => {
          console.log('error');
          this.notificationService.error(null);
        });
  }

  getPasswordPolicy() {

    this.blockUIService.startBlockUILoader();

    const url: string = this.configs.passwordPolicyController;
    const params: any = {};

    this.dataService
      .PostRequestWithBasicAuth(url, null, this.authServerUrl)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe((data: any) => {
        if (data != null) {
          if (data.isError) {
            //error messages here
            this.notificationService.error(data.messages[0].description);
          }
          else {
            this.passwordPolicy = data.returnObject;
            this.criteriaMet = new Array(this.passwordPolicy.length).fill(false);
            this.setPattern();
          }
        }
      }, error => () => {
        this.blockUIService.stopBlockUILoader();
      });
  }

  setPattern() {
    const validators: ValidatorFn[] = this.passwordPolicy.map((criterion, index) => {
      return (control: AbstractControl): { [key: string]: any } | null => {
        const regex = new RegExp(criterion.regexPattern);
        const valid = control.value && regex.test(control.value) ? true : false;
        this.criteriaMet[index] = valid;
        return valid ? null : { [criterion.description]: true };
      };
    });

    this.changePasswordFormGroup.get('newpassword')?.setValidators([Validators.required, ...validators]);
    this.changePasswordFormGroup.get('newpassword')?.updateValueAndValidity();
  }

  isFormValid(): boolean {
    return this.criteriaMet.every(met => met) && this.changePasswordFormGroup.valid;
  }

  bindSavedValues(data) {

    this.changeNameFormGroup.patchValue(data);
    this.changeEmailFormGroup.patchValue(data);
  }

  changeNameSaveHandler() {

    if (this.changeNameFormGroup.valid) {

      this.blockUIService.startBlockUILoader();

      const url: string = this.configs.userController + 'SaveLocalUser';

      const user: any = this.currentUser;

      user.firstName = this.changeNameFormGroup.get('firstName').value;
      user.lastName = this.changeNameFormGroup.get('lastName').value;
      //user.preferedName = this.changeNameFormGroup.get('preferedName').value;

      this.dataService.add<any>(url, user)
        .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
        .subscribe((data: any) => {
          if (data != null) {
            if (data.isError) {
              //error messages here
              this.notificationService.error(data.messages[0].description);
              this.blockUIService.stopBlockUILoader();
            }
            else {
              this.notificationService.sucess();
            }
          }
        }, error => () => {
          this.blockUIService.stopBlockUILoader();

        });

    }
    else {
      this.formsHandler.formValidation(this.changeNameFormGroup);
    }
  }

  changeEmailSaveHandler() {

    if (this.changeEmailFormGroup.valid) {

      const url: string = this.configs.userController + 'ChangeEmail';

      const user: any = this.currentUser;

      user.email = this.changeEmailFormGroup.get('email').value;

      const modelObject = {
        message: this.languageFileObject.default.App.Dashboard.User.ChangeEmailConfirmationMessage,
        buttonOne: this.languageFileObject.default.App.Dashboard.User.Yes,
        buttonTwo: this.languageFileObject.default.App.Dashboard.User.No
      }

      const dialogRef = this.confirmationDialog.open(ConfirmationDialogComponent, { data: modelObject, disableClose: true, width: "330px", panelClass: "hcc-cd" });
      dialogRef.afterClosed().toPromise().then((res) => {
        if (res) {

          this.blockUIService.startBlockUILoader();

          this.dataService.add<any>(url, user)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe((data: any) => {
              if (data != null) {
                if (data.isError) {
                  //error messages here
                  this.notificationService.error(data.messages[0].description);
                  this.blockUIService.stopBlockUILoader();
                }
                else {
                  this.notificationService.sucess({ customDisplayMsg: this.languageFileObject.default.App.Dashboard.User.EmailChangedMessage, title: this.languageFileObject.default.Shared.ToastrMessages.Title.Success });
                  this.logoutService.logout(false);
                }
              }
            }, error => () => {
              this.blockUIService.stopBlockUILoader();

            });
        }
      });

    }
    else {
      this.formsHandler.formValidation(this.changeEmailFormGroup);
    }
  }

  public openConfirmationDialogForPssswordChange() {
    this.changePasswordFormGroup.markAllAsTouched();
    if (this.changePasswordFormGroup.valid && this.changePasswordFormGroup.controls.newpassword.value === this.changePasswordFormGroup.controls.renewpassword.value) {
      const modelObject = {
        message: this.languageFileObject.default.App.Dashboard.User.ResetPasswordConfirmation,
        buttonOne: this.languageFileObject.default.App.Dashboard.User.Yes,
        buttonTwo: this.languageFileObject.default.App.Dashboard.User.No
      }

      const dialogRef = this.confirmationDialog.open(ConfirmationDialogComponent, { data: modelObject, disableClose: true, width: "330px", panelClass: "hcc-cd" });
      dialogRef.afterClosed().toPromise().then((res) => {
        if (res) {
          this.changePasswordSaveHandler();
        }
      })
    }
  }

  changePasswordSaveHandler() {

    if (this.changePasswordFormGroup.get('currentpassword').value)
      this.changePasswordFormGroup.get('currentpassword').setValue(this.changePasswordFormGroup.get('currentpassword').value.trim());

    if (this.changePasswordFormGroup.get('currentpassword').value)
      this.changePasswordFormGroup.get('newpassword').setValue(this.changePasswordFormGroup.get('newpassword').value.trim());

    if (this.changePasswordFormGroup.get('renewpassword').value)
      this.changePasswordFormGroup.get('renewpassword').setValue(this.changePasswordFormGroup.get('renewpassword').value.trim());

    if (this.changePasswordFormGroup.valid) {

      if (this.validateBeforeSave()) {

        this.blockUIService.startBlockUILoader();

        const url: string = this.configs.userController + 'ChangePassword';

        const params: any = {
          "userEmail": this.storageUserDeailsHandler.getLoggedInUserName(),
          "oldPassword": this.changePasswordFormGroup.get('currentpassword').value,
          "newPassword": this.changePasswordFormGroup.get('newpassword').value,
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
                this.changePasswordFormGroup.reset();
                this.logoutService.logout(false);
              }
            }
          }, error => () => {
            this.blockUIService.stopBlockUILoader();

          });

      }
    }
    else {
      this.formsHandler.formValidation(this.changePasswordFormGroup);
    }
  }

  validateBeforeSave() {

    if (/\s/.test(this.changePasswordFormGroup.get('newpassword').value || /\s/.test(this.changePasswordFormGroup.get('renewpassword').value))) {
      this.notificationService.warning({ customDisplayMsg: this.languageFileObject.default.App.Dashboard.UserPasswordChange.PasswordIlleagleCharacterhbody, title: this.languageFileObject.default.App.Dashboard.UserPasswordChange.PasswordIlleagleCharactertitle });
      return false;
    }

    if (this.changePasswordFormGroup.get('newpassword').value != this.changePasswordFormGroup.get('renewpassword').value) {
      this.notificationService.warning({ customDisplayMsg: this.languageFileObject.default.App.Dashboard.UserPasswordChange.Passwordmissmatchbody, title: this.languageFileObject.default.App.Dashboard.UserPasswordChange.Passwordmissmatchtitle });;
      return false;
    }
    return true;
  }

  redirectToList() {
    this.router.navigate(['./dashboard/landing']);
  }

  toggleExpansionPanel(value: boolean) {
    this.isPasswordChangeExpanded = value;
  }

  submitPasswordChangeForm(event, val: boolean = true) {
    event.stopPropagation();
    this.isPasswordChangeExpanded = val;
  }

  public handleEditUser() {
    const dialogRef = this.dialog.open(UserProfileManageComponent, {
      data: {
        title: "Edit User Profile",
        userId: this.currentUser.uniqueId,
        roleList: this.roleList,
        subsidiaryList: this.subsidiaryList
      },
      width: '48%',
      height: '100%',
      position: { right: '0', top: '0' }
    });

    dialogRef.afterClosed().toPromise().then((result) => {
      if (result) {
        this.selectedRoles = [];
        this.getUser();
      }
    });
  }

  getTooltipValues(roles) {
    const arr = [];
    roles.forEach((data, i) => {
      if (i !== 0) {
        arr.push(data.name);
      }
    });
    return arr.toString();
  }

  public getMfaStatus(): void {
    this.blockUIService.startBlockUILoader();

    const url = this.configs.authAccountController + this.configs.isTwoFactorAuthSetupCompleted;

    this.dataService.getAllByPost<any>(url, null, this.authServerUrl)
      .pipe(
        finalize(() => this.blockUIService.stopBlockUILoader())
      )
      .subscribe(
        data => {
          if (data && !data.isError && data.returnObject) {
            this.is2FaConfigured = data.returnObject.is2FaConfigured;
            this.is2FaEnabled = data.returnObject.is2FaEnabled;
            this.isLoaded = true;
          } else {
            this.isLoaded = true;
          }
        },
        error => {
          this.isLoaded = true;
          console.error('Error fetching MFA status:', error);
        }
      );
  }

}