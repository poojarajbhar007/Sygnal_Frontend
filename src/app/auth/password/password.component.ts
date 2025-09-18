import { Component } from '@angular/core';
import { AbstractControl, UntypedFormControl, UntypedFormGroup, ValidatorFn, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ReCaptchaV3Service } from 'ng-recaptcha';
import { finalize } from 'rxjs/operators';
import { DataService } from 'src/shared/services/global/data.service';
import { FormHandlerService } from 'src/shared/services/global/form-handler.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import * as _ from 'underscore';

@Component({
  selector: 'app-password',
  templateUrl: './password.component.html',
  styleUrls: ['./password.component.scss']
})
export class PasswordComponent {

  private formControlNames = ['newpassword', 'renewpassword'];
  private authServerUrl: string;
  public languageFileObject: any;
  public resetPasswordForm: UntypedFormGroup;
  public passwordPolicy : any;
  public userId: number;
  public isAllCriteriaMatched: boolean;
  public isInvalid: boolean = false;
  public isShowPswd: boolean = false;
  public isShowConfirmPswd: boolean = false;
  public criteriaValid: boolean = false;
  public newPasswordType: string = 'password';
  public confirmPasswordType: string = 'password';
  public criteriaMet: any;
  private uniqueId: number;

  constructor(private router: Router, private route: ActivatedRoute, private configs: Configuration, private blockUIService: UILoaderService, private dataService: DataService, private notificationService: NotificationHandlerService, private formsHandler: FormHandlerService, private recaptchaV3Service: ReCaptchaV3Service) {
    this.authServerUrl = configs.authServerAPIURL;
    this.languageFileObject = configs.languageFileObject;
    this.getParamData();
  }

  ngOnInit(): void {
    this.initializeFormControls();
  }

  private initializeFormControls() {
    this.resetPasswordForm = new UntypedFormGroup({});

    _.each(this.formControlNames, function (controlName, i) {
        this.resetPasswordForm.addControl(controlName, new UntypedFormControl({ value: '', disabled: false }, [Validators.required]));
    }, this);
  }

  getParamData() {

    this.route.params.subscribe(params => {
        this.uniqueId = params['uniqueId'];
        if(!this.uniqueId)
            this.router.navigate(['/auth/login']);

        this.checkLinkValidity();
    })
  }

  checkLinkValidity(){
    this.blockUIService.startBlockUILoader();

    const url: string = this.configs.accountController + "ResetPasswordValidityCheck";
    const params: any = {
        "uniqueId": this.uniqueId.toString()
    };

    this.dataService
      .PostRequestWithBasicAuth(url, params, this.authServerUrl)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe((data: any) => {
          if (data != null) {
              if (data.isError) {
                  //error messages here
                  this.isInvalid = true;
                  this.notificationService.error(data.messages[0].description);
                  this.blockUIService.stopBlockUILoader();
              }
              else {
                  this.isInvalid = !data.returnObject;
                  if(data.returnObject){
                      this.getPasswordPolicy();
                  }
              }
          }
      }, error => () => {
          this.blockUIService.stopBlockUILoader();

      });
  }

  getPasswordPolicy(){

    this.blockUIService.startBlockUILoader();

    const url: string = this.configs.passwordPolicyController;
    const params: any = { };

    this.dataService
      .PostRequestWithBasicAuth(url, null, this.authServerUrl)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe((data: any) => {
          if (data != null) {
              if (data.isError) {
                  //error messages here
                  this.notificationService.error(data.messages[0].description);
                  this.blockUIService.stopBlockUILoader();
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

    this.resetPasswordForm.get('newpassword')?.setValidators([Validators.required, ...validators]);
    this.resetPasswordForm.get('newpassword')?.updateValueAndValidity();
  }

  criteriaValidCheck() {
    this.criteriaMet = this.passwordPolicy.map((criterion: any, i: number) => {
      const regex = new RegExp(criterion.regexPattern);
      return regex.test(this.resetPasswordForm.get('newpassword')?.value || '');
    });
  }

  isFormValid(): boolean {
    return this.criteriaMet.every(met => met) && this.resetPasswordForm.valid;
  }

  resetPassword(){

    if (this.resetPasswordForm.get('newpassword').value)
        this.resetPasswordForm.get('newpassword').setValue(this.resetPasswordForm.get('newpassword').value.trim());

    if (this.resetPasswordForm.get('renewpassword').value)
        this.resetPasswordForm.get('renewpassword').setValue(this.resetPasswordForm.get('renewpassword').value.trim());

    if (this.resetPasswordForm.valid && (this.resetPasswordForm.get('newpassword').value === this.resetPasswordForm.get('renewpassword').value)) {

        this.blockUIService.startBlockUILoader();

        const url: string = this.configs.userController + 'ChangePassword';

        const params: any = {
            "uniqueId": this.uniqueId.toString(),
            "newPassword": this.resetPasswordForm.get('newpassword').value,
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
                        this.notificationService.sucess({ customDisplayMsg: this.languageFileObject.default.App.Auth.Password.PasswordUpdatedSuccessfully, title: this.languageFileObject.default.Shared.ToastrMessages.Title.Success });
                        this.router.navigate(['/auth/login']);
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            }, error => () => {
                this.notificationService.error(null);
            });
    }
    else {
        this.formsHandler.formValidation(this.resetPasswordForm);
    }
  }

  cancel() {
    this.router.navigate(['/auth/login']);
  }
  
  invalidReset() {
    this.router.navigate(['/auth/resetPassword']);
  }

}
