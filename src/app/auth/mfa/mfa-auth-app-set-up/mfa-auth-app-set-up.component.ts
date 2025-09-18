import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from "@angular/router";
import { finalize } from "rxjs/operators";
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from "src/shared/services/global/notification.service";
import { StorageUserDetailsHandlerService } from "src/shared/services/global/storageuserdetailshandler";
import { UILoaderService } from "src/shared/services/global/ui-loader.service";
import { Configuration } from "src/shared/utilities/configuration";
@Component({
  selector: 'app-mfa-auth-app-set-up',
  templateUrl: './mfa-auth-app-set-up.component.html',
  styleUrls: ['./mfa-auth-app-set-up.component.scss']
})
export class MfaAuthAppSetUpComponent {
  qrCodeData: string;
  private authServerUrl: string;
  public userName: string;
  isResendEnable = false;
  otpCode: string = '';
  isVerified: boolean | null = null;
  isOtpScreenRequested: boolean | null = null;
  public isScanner: boolean = true;
  public key;
  public form: FormGroup;
  @Output() moveNext = new EventEmitter<void>();
  @Input() isBackupNeedToshow;
  isBackupOptionSelected: boolean = false;
  public backupEmail;
  public attemptCount: number = 0;
  public isButtonDisabled: boolean = false;

  constructor(
    public router: Router,
    private dataService: DataService,
    private notificationService: NotificationHandlerService,
    private blockUIService: UILoaderService,
    private userDetailsService: StorageUserDetailsHandlerService,
    private configs: Configuration,
    private formBuilder: FormBuilder
  ) {
    this.authServerUrl = configs.authServerAPIURL;
  }

  ngOnInit(): void {
    this.userName = this.userDetailsService.getLoggedInUserName();
    if (this.userName)
      this.generateQRCode();

    this.initForm();
  }

  private initForm(): void {
    this.form = this.formBuilder.group({
      email: [null, Validators.required],
      key: ['', Validators.required]
    });
  }

  generateQRCode() {
    this.blockUIService.startBlockUILoader();
    const url = this.configs.authAccountController + this.configs.generateSecret;
    var params: any = {
      email: this.userName
    };

    this.dataService.getAllByPost<any>(url, params, this.authServerUrl)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            //gets company data
            if (data.returnObject) {
              this.qrCodeData = data.returnObject.url;
              this.key = data.returnObject.seceret;
              this.form.get('email').patchValue(this.userName);
              this.form.get('key').patchValue(this.key);
            }
          }
          else {
            this.notificationService.error(data.messages[0].description);
          }
          this.blockUIService.stopBlockUILoader();
        }
        else {
          console.log('error');
          this.notificationService.error(null);
        }
      });
  }

  validateCode() {
    this.attemptCount++;
    this.blockUIService.startBlockUILoader();
    const url = this.configs.authAccountController + this.configs.validateCode;
    var params: any = {
      email: this.userName,
      code: this.otpCode,
      securityKey: this.form.get('key').value
    };

    this.dataService.getAllByPost<any>(url, params, this.authServerUrl)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            //gets company data
            if (data.returnObject) {
              this.notificationService.sucess();
              if (this.isBackupNeedToshow) { this.onMoveToNext(); }
              else {
                this.router.navigate(["/auth/company-login"]);
              }
            }
          }
          else {
            this.notificationService.error(data.messages[0].description);
          }
          this.blockUIService.stopBlockUILoader();
        }
        else {
          console.log('error');
          this.notificationService.error(null);
        }
        if (this.attemptCount >= 3) {
          this.isButtonDisabled = true;
          setTimeout(() => {
            this.attemptCount = 0;
            this.isButtonDisabled = false;
          }, 15000);
        }
      });
  }

  performNavigationAction(action: boolean) {
    this.isOtpScreenRequested = action;
  }

  changeIsScanner(event: Event): void {
    event.preventDefault();
    this.isScanner = !this.isScanner;
  }

  copyText(text: string): void {
    if (text == 'email') {
      text = this.form.get('email').value;
    }
    else {
      text = this.form.get('key').value;
    }
    navigator.clipboard
      .writeText(text)
      .then(() => {
      })
      .catch((err) => {
        console.error('Failed to copy text: ', err);
      });
  }

  onMoveToNext(): void {
    this.moveNext.emit();
  }

  loadBackupEmail(action) {
    this.blockUIService.startBlockUILoader();
    const url = this.configs.userController + this.configs.getUserBackupEmail;
    this.dataService.getAllByGet<any>(url, null, this.authServerUrl)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            //gets company data
            if (data.returnObject) {
              this.backupEmail = data.returnObject.backupEmail;
              this.isBackupOptionSelected = action;
            }
          }
          else {
            this.backupEmail = "";
            this.isBackupOptionSelected = action;
          }
          this.blockUIService.stopBlockUILoader();
        }
        else {
          console.log('error');
          this.notificationService.error(null);
        }
      });
  }

  refreshPage() {
    this.isBackupOptionSelected = !this.isBackupOptionSelected;
  }

  navigate(action) {
    this.loadBackupEmail(action);
  }
}
