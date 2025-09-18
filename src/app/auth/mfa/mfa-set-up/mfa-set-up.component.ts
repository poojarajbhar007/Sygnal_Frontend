import { Component, Input, OnInit, ViewChild } from '@angular/core';
import { MatStepper } from '@angular/material/stepper';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthTokenHandlerService } from 'src/shared/services/global/authenciation-token-handler';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { StorageHandlerService } from 'src/shared/services/global/storagehandler.service';
import { Configuration } from "src/shared/utilities/configuration";

@Component({
  selector: 'app-mfa-set-up',
  templateUrl: './mfa-set-up.component.html',
  styleUrls: ['./mfa-set-up.component.scss']
})
export class MfaSetUpComponent implements OnInit {

  public tabIndex = 0;
  public isBackupNeedToshow = true;
  @ViewChild(MatStepper) stepper!: MatStepper;
  private authServerUrl: string;
  @Input() isUserProfile;
  public isBackup = false;

  constructor(private route: ActivatedRoute,
    private configs: Configuration,
    private dataService: DataService,
    private notificationService: NotificationHandlerService,
    public router: Router,
    private storageService: StorageHandlerService,
    private authTokenService: AuthTokenHandlerService) {
    this.authServerUrl = configs.authServerAPIURL;
  }

  ngOnInit(): void {
    if (!this.isUserProfile) {
      this.route.params.subscribe(param => {
        this.isBackupNeedToshow = (!this.authTokenService.isMfaConfigured() && !JSON.parse(this.storageService.getLocalStorage('is2FaSetUpCompleted') || 'false'));
      })
    }
  }

  tabClick(event): void {
    if (event.selectedIndex === 3 && !this.isBackup) {
      setTimeout(() => {
        this.stepper.selectedIndex = event.previouslySelectedIndex;
      }, 0);
      this.tabIndex = event.selectedIndex;
      return;
    }
  }

  moveToNextStep(): void {
    ++this.tabIndex;
    if (this.tabIndex > 0) {
      this.stepper.steps.toArray()[this.stepper.selectedIndex].completed = true;
    }
    if (this.stepper.selectedIndex === 2) {
      this.isBackup = true;
    }
    this.stepper.next();
    }
} 