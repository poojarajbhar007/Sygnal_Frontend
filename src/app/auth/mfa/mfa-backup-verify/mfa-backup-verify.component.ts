import { Component, EventEmitter, HostListener, Input, OnInit, Output } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';

@Component({
  selector: 'app-mfa-backup-verify',
  templateUrl: './mfa-backup-verify.component.html',
  styleUrls: ['./mfa-backup-verify.component.scss']
})
export class MfaBackupVerifyComponent implements OnInit {
  securityForm: FormGroup;
  private authServerUrl: string;
  showDropdown: boolean[] = [false, false, false];
  isBackupEmailAvailable: boolean = false;
  @Input() backupEmail: string;
  isSubmitting = false;
  securityQuestions = [];
  otp: number;
  public defaultQuestion = {
    text: 'Select Question',
    id: null
  };
  isResendEnable = true;
  @Output() refreshPage = new EventEmitter<void>();
  public attemptCount: number = 0;
  public isButtonDisabled: boolean = false;

  constructor(
    public router: Router,
    private formBuilder: FormBuilder,
    private dataService: DataService,
    private notificationService: NotificationHandlerService,
    private blockUIService: UILoaderService,
    private configs: Configuration,
  ) {

    this.authServerUrl = configs.authServerAPIURL;
    this.initForm();
  }

  ngOnInit(): void {
    this.initForm();
    this.isBackupEmailAvailable = this.backupEmail?.length > 0 ? true : false;
    if (!this.isBackupEmailAvailable) {
      this.getUserSecurityQuestions();
    }
    else {
      this.sendCode();
    }
  }


  getUserSecurityQuestions() {
    this.blockUIService.startBlockUILoader();
    const url = this.configs.companyController + this.configs.getUserSecurityQuestions;
    this.dataService.getAllByGet<any>(url, null, this.authServerUrl)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            //gets company data
            if (data.returnObject) {
              this.securityQuestions = data.returnObject.map(x => ({
                id: x.id,
                text: x.question
              }));
            }
          }
          else {
            this.securityForm.disable();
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

  private initForm(): void {
    this.securityForm = this.formBuilder.group({
      question1: ['', Validators.required],
      answer1: ['', Validators.required],
    });
  }

  // Close dropdown when clicking outside
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const clickedElement = event.target as HTMLElement;
    if (!clickedElement.closest('.custom-select')) {
      this.showDropdown = [false, false, false];
    }
  }

  toggleDropdown(index: number, event: Event): void {
    // Prevent event bubbling to document click handler
    event.stopPropagation();
    this.showDropdown = this.showDropdown.map((_, i) => i === index ? !this.showDropdown[i] : false);
  }

  // Get available questions for a specific dropdown
  getAvailableQuestions(currentIndex: number): any[] {
    const selectedQuestions = [
      this.securityForm.get('question1')?.value
    ];

    return this.securityQuestions.filter(question =>
      !selectedQuestions.includes(question.id) ||
      selectedQuestions[currentIndex] === question.id
    );
  }

  onSubmit(): void {
    this.securityForm.markAllAsTouched();
    if (this.securityForm.valid && !this.isSubmitting) {
      this.isSubmitting = false;

      // Prepare the request payload
      const params = {
        questionId: this.securityForm.get('question1').value.id,
        answer: this.securityForm.get('answer1').value
      };

      this.blockUIService.startBlockUILoader();
      const url = this.configs.companyController + this.configs.checkUserAnswer;
      this.dataService.getAllByPost<any>(url, params, this.authServerUrl)
        .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
        .subscribe(data => {
          if (data != null) {
            if (!data.isError) {
              //gets company data
              if (data.returnObject) {
                this.isSubmitting = true;
                this.router.navigate(['/auth/mfa-setup'])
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
  }

  verifyCode() {
    this.attemptCount++;
    const params = {
      email: this.backupEmail,
      otp: this.otp
    };

    this.blockUIService.startBlockUILoader();
    const url = this.configs.otpController + this.configs.validateVerificationCode;
    this.dataService.getAllByPost<any>(url, params, this.authServerUrl)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            //gets company data
            if (data.returnObject) {
              this.router.navigate(['/auth/mfa-setup'])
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
    this.isBackupEmailAvailable = action
    if (this.isBackupEmailAvailable === true) {
      this.sendCode()
    }
  }

  sendCode() {
    this.otp = null;
    if (this.isResendEnable) {
      this.isResendEnable = false;
      setTimeout(() => {
        this.isResendEnable = true;
      }, 30000);
      const params = {
        email: this.backupEmail
      };

      this.blockUIService.startBlockUILoader();
      const url = this.configs.otpController + this.configs.sendEmailVerificationCode;
      this.dataService.getAllByPost<any>(url, params, this.authServerUrl)
        .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
        .subscribe(data => {
          if (data != null) {
            if (!data.isError) {
              //gets company data
              if (data.returnObject) {
                this.notificationService.sucess({ customDisplayMsg: "Code Sent", title: null });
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
  }

  navigate() {
    this.refreshPage.emit();
  }
}
