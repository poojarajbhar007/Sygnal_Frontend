import { Component } from "@angular/core";
import { UntypedFormControl, UntypedFormGroup, Validators } from "@angular/forms";
import { Router } from "@angular/router";
import { finalize } from "rxjs/operators";
import { DataService } from "../../../shared/services/global/data.service";
import { FormHandlerService } from "../../../shared/services/global/form-handler.service";
import { NotificationHandlerService } from "../../../shared/services/global/notification.service";
import { StorageUserDetailsHandlerService } from "../../../shared/services/global/storageuserdetailshandler";
import { UILoaderService } from "../../../shared/services/global/ui-loader.service";
import { Configuration } from "../../../shared/utilities/configuration";

@Component({
  selector: "app-login-otp",
  templateUrl: "./login-otp.component.html",
  styleUrls: ["./login-otp.component.scss"],
})
export class LoginOTPComponent {
  private languageFileObject: any;
  public parentForm: UntypedFormGroup;
  private authServerUrl: string;
  isResendEnable = false;

  constructor(
    private formsHandler: FormHandlerService,
    public router: Router,
    private dataService: DataService,
    private notificationService: NotificationHandlerService,
    private blockUIService: UILoaderService,
    private userDetailsService: StorageUserDetailsHandlerService,
    private configs: Configuration,
    private configService: Configuration
  ) {
    this.authServerUrl = configs.authServerAPIURL;
    this.buildFormControls();
    this.languageFileObject = this.configService.languageFileObject;
    setTimeout(() => {
      this.isResendEnable = true;
    }, 30000);
  }

  buildFormControls() {
    this.parentForm = new UntypedFormGroup({
      otp: new UntypedFormControl("", [Validators.required]),
    });
  }

  validateOtp() {
    if (this.parentForm.valid) {
      this.blockUIService.startBlockUILoader();
      const url: string = this.configs.otpController;
      const params = this.parentForm.getRawValue();
      this.dataService
        .getAllByPost(url, params, this.authServerUrl)
        .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
        .subscribe(
          (data: any) => {
            if (data !== null) {
              if (!data.isError) {
                if (data.returnObject) {
                  //checks if Super Admin
                  const isSuperAdmin: boolean =
                    this.userDetailsService.isSuperAdmin();
                  if (isSuperAdmin) this.router.navigate(["/admin"]);
                  else this.router.navigate(["/auth/company-login"]);
                } else this.router.navigate(["/auth/login"]);
              } else
                this.notificationService.error(data.messages[0].description);
            }
          },
          (error) => () => {
            this.blockUIService.stopBlockUILoader();
          }
        );
    } else this.formsHandler.formValidation(this.parentForm);
  }

  resend() {
    this.blockUIService.startBlockUILoader();
    const url: string = this.configs.otpController;
    this.isResendEnable = false;
    setTimeout(() => {
      this.isResendEnable = true;
    }, 30000);
    this.dataService
      .getAllByGet(url, "", this.authServerUrl)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(
        (data: any) => {
          if (data !== null) {
            if (!data.isError) {
              if (data.returnObject) {
                this.notificationService.sucess({
                  customDisplayMsg:
                    this.languageFileObject.default.App.Auth.Login.OTPPage
                      .SuccessMessageResend,
                  title:
                    this.languageFileObject.default.Shared.ToastrMessages.Title
                      .Success,
                });
              }
            } else this.notificationService.error(data.messages[0].description);
          }
        },
        (error) => () => {
          this.blockUIService.stopBlockUILoader();
        }
      );
  }
}
