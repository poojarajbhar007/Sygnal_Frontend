import { Component, HostListener, Input, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from "@angular/router";
import { finalize } from "rxjs/operators";
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from "src/shared/services/global/notification.service";
import { StorageHandlerService } from 'src/shared/services/global/storagehandler.service';
import { UILoaderService } from "src/shared/services/global/ui-loader.service";
import { Configuration } from 'src/shared/utilities/configuration';

@Component({
  selector: 'app-mfa-backup',
  templateUrl: './mfa-backup.component.html',
  styleUrls: ['./mfa-backup.component.scss']
})
export class MfaBackupComponent implements OnInit {
  securityForm: FormGroup;
  backupEmailForm: FormGroup;
  private authServerUrl: string;
  showDropdown: boolean[] = [false, false, false];
  isEmailScreenOpened: boolean = false;
  isEmailSent: boolean = false;
  isSubmitting = false;
  securityQuestions = [];
  email: string;
  otp: number;
  public defaultQuestion = {
    text: 'Select Question',
    id: null
  };
  selectedQuestions = {
    question1: null,
    question2: null,
    question3: null,
  };
  isResendEnable = true;

  @Input() isUserProfile;
  public attemptCount: number = 0;
  public isButtonDisabled: boolean = false;

  constructor(
    public router: Router,
    private formBuilder: FormBuilder,
    private dataService: DataService,
    private notificationService: NotificationHandlerService,
    private blockUIService: UILoaderService,
    private configs: Configuration,
    private storageService: StorageHandlerService
  ) {
    this.authServerUrl = configs.authServerAPIURL;
    this.initForm();
  }

  ngOnInit(): void {
    this.getSecurityQuestions()
  }


  getSecurityQuestions() {
    this.blockUIService.startBlockUILoader();
    const url = this.configs.companyController + this.configs.getSecurityQuestions;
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
      question1: [null, Validators.required],
      answer1: ['', Validators.required],
      question2: [null, Validators.required],
      answer2: ['', Validators.required],
      question3: [null, Validators.required],
      answer3: ['', Validators.required]
    });

    this.backupEmailForm = this.formBuilder.group({
      backupEmail: [null, Validators.required]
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

  getAvailableQuestions(currentIndex: number): any[] {
    const selectedQuestions = [
      this.securityForm.get('question1')?.value?.id,
      this.securityForm.get('question2')?.value?.id,
      this.securityForm.get('question3')?.value?.id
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
        SecurityQuestions: [
          {
            questionId: this.securityForm.get('question1').value.id,
            answer: this.securityForm.get('answer1').value
          },
          {
            questionId: this.securityForm.get('question2').value.id,
            answer: this.securityForm.get('answer2').value
          },
          {
            questionId: this.securityForm.get('question3').value.id,
            answer: this.securityForm.get('answer3').value
          }
        ]
      };

      this.blockUIService.startBlockUILoader();
      const url = this.configs.companyController + this.configs.submitSecurityAnswers;
      this.dataService.getAllByPost<any>(url, params, this.authServerUrl)
        .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
        .subscribe(data => {
          if (data != null) {
            if (!data.isError) {
              //gets company data
              if (data.returnObject) {
                this.isSubmitting = true;
                if (this.isUserProfile) {
                  this.notificationService.sucess();
                  window.location.reload();
                }
                else {
                  this.storageService.setLocalStorage("is2FaSetUpCompleted", JSON.stringify(true));
                  this.router.navigate(['/auth/mfa-complete']);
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
        });
    }
  }

  sendCode(isbackupEmail: any) {
    this.otp = null;
    if (this.isResendEnable) {
      this.isResendEnable = false;
      setTimeout(() => {
        this.isResendEnable = true;
      }, 30000);
      this.backupEmailForm.markAllAsTouched();
      if (!isbackupEmail || this.backupEmailForm.controls.backupEmail.value.length > 0) {
        const params = {
          email: this.backupEmailForm.controls.backupEmail.value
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
                  this.isEmailSent = true;
                  this.isEmailScreenOpened = false;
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
  }

  verifyCode() {
    this.attemptCount++;
    const params = {
      email: this.backupEmailForm.controls.backupEmail.value,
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
              if (this.isUserProfile != undefined && this.isUserProfile) {
                this.notificationService.sucess();
                window.location.reload();
              }
              else {
                this.storageService.setLocalStorage("is2FaSetUpCompleted", JSON.stringify(true));
                this.router.navigate(['/auth/mfa-complete']);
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

  performNavigationAction(action: boolean): void {
    this.securityForm.reset();
    this.backupEmailForm.reset();
    this.isEmailScreenOpened = action;
    this.isEmailSent = !action;
  }

  navigateToSecurityQuestionScreen(): void {
    this.isEmailScreenOpened = false;
    this.isEmailSent = false;
  }

  onQuestionChange(dropdownName: string, selectedValue: any) {
    this.selectedQuestions[dropdownName] = selectedValue;
  }
}