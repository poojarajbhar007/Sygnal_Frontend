import { Component, HostListener, OnInit, ViewChild, DoCheck, ElementRef } from "@angular/core";
import { MatSidenav } from "@angular/material/sidenav";
import { DomSanitizer } from "@angular/platform-browser";
import { Router } from "@angular/router";
import { DEFAULT_INTERRUPTSOURCES, Idle } from "@ng-idle/core";
import { Keepalive } from "@ng-idle/keepalive";
import { MessageCategory, ClientTypes } from "src/shared/constants/constant";
import { StorageHandlerService } from "src/shared/services/global/storagehandler.service";
import * as _ from "underscore";
import { AuthTokenHandlerService } from "../../shared/services/global/authenciation-token-handler";
import { DataService } from "../../shared/services/global/data.service";
import { LogoutHandlerService } from "../../shared/services/global/logout-handler.service";
import { NotificationContent } from "../../shared/services/global/signalr-service/notification-content.model";
import { SignalRService } from "../../shared/services/global/signalr-service/signalr-service";
import { StorageUserDetailsHandlerService } from "../../shared/services/global/storageuserdetailshandler";
import { Configuration } from "../../shared/utilities/configuration";
import { DrawerItemExpandedFn, DrawerItem, DrawerSelectEvent } from "@progress/kendo-angular-layout";
import { MatMenuTrigger } from "@angular/material/menu";
import { NotificationHandlerService } from "src/shared/services/global/notification.service";
import { NgxPermissionsService } from 'ngx-permissions';
import { GlobalSharedService } from "src/shared/services/global/global-shared.service";
import { State } from '@progress/kendo-data-query';

@Component({
  selector: "app-dashboard",
  templateUrl: "./dashboard.component.html",
  styleUrls: ["./dashboard.component.scss"],
})
export class DashboardComponent implements OnInit, DoCheck {
  public state: State = {
    skip: 0,
    take: 10
  };
  public clientTypeList: any[] = [];
  public items;
  public sidenavMode: string = "side";
  public sidenavOpened: boolean = true;
  thumbnail: any;
  suboption: string;
  public clickedPath: any;
  public userName: string;
  companyName: string;
  public showDropdown: boolean = false;
  profilePicUrl: string;

  public styleClass: string;
  isSubmenuOpen: any = false;

  idleState = "Not started.";
  public isIdle = false;
  lastPing?: Date = null;
  idleTime: any = 5;
  languageFileObject: any;
  public notificationList: NotificationContent[] = [];
  public icon = "notification";
  public expandedMenu: boolean = false;
  public activeRoute: any;
  public FSMode: boolean = false;
  @ViewChild("sidenav", { static: true }) public sidenav: MatSidenav;
  selected: any;
  previousMenuItem: any;
  broadCastChannel = new BroadcastChannel('authentication');
  public isSubMenuOpened: boolean = false;
  public clientTypes = ClientTypes;

  constructor(
    private loggedInUserDetails: StorageUserDetailsHandlerService,
    private authTokenService: AuthTokenHandlerService,
    private router: Router,
    private storageService: StorageHandlerService,
    private sanitizer: DomSanitizer,
    private configs: Configuration,
    private _dataService: DataService,
    private globalSharedService: GlobalSharedService,
    private idle: Idle,
    private keepalive: Keepalive,
    private logoutService: LogoutHandlerService,
    private signalRService: SignalRService,
    private notificationService: NotificationHandlerService,
    private permissionsService: NgxPermissionsService,
    private elementRef: ElementRef
  ) {
    this.isSubmenuOpen = this.navItems.map(_ => false);

    this.languageFileObject = this.configs.languageFileObject;
  }

  reset() {
    this.isIdle = false;
    this.idle.watch();
  }

  async ngOnInit(): Promise<void> {
    this.authTokenService.setUserInfo();
    this.userName = this.getLoggedInName();
    this.companyName = this.loggedInUserDetails.getLoggedInCompanyName();
    this.checkForMobileView();
    this.getCompanyConfiguration();

    //establishes SignalR connection
    this.signalRService.initiateSignalRConnection();
    this.signalRService.notificationData.subscribe((data) => {
      this.broadCastChannel.onmessage = (event) => {
        if((event.data === 'companyLogin')) {
          this.notificationList = [];
        }
      }
      this.notificationList.push(data);
      this.processNotification(data.messageCategory, data.id);
    });

    this.profilePicUrl = this.loggedInUserDetails.getProfilePic();

    this.globalSharedService.getGlobalData().subscribe((val) => {
      this.FSMode = val.isFullScreen;
    });
    this.globalSharedService.getChangesOfCompanyConfiguration().subscribe((val) => {
      this.getCompanyConfiguration();
    })
    this.checkActiveItemsCount();
    this.getIntegrationReferences();
    this.loadClientTypeDetails();
    this.globalSharedService.clientTypeUpdated().subscribe(val => {
      if(val) {
        this.loadClientTypeDetails();
      }
    })
  }

  ngAfterViewInit() {
    this.globalSharedService.event$.subscribe((data) => {
      setTimeout(() => {
        const element = this.elementRef.nativeElement.querySelector('#dashboard .mat-drawer-content.mat-sidenav-content');
        element.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
      }, 0);
    });
  }

  setIdleConfig(idleTimeInSeconds, timeOutTimeInSeconds) {
    this.idleTime = Number(idleTimeInSeconds ? idleTimeInSeconds : this.configs.idleTimeInSeconds);
    this.activeRoute = this.router.url.split("/dashboard");
    this.clickedPath = this.activeRoute[this.activeRoute.length - 1];
    this.clickedPath = '/dashboard' + this.clickedPath;
    // sets an idle initial timeout of 1800 seconds from Company Configuration
    this.idle.setIdle(this.idleTime);
    // sets an idle initial timeout of 1800 seconds. After 60 seconds of inactivity, the user will be considered timed out.
    this.idle.setTimeout(Number(timeOutTimeInSeconds ? timeOutTimeInSeconds : this.configs.idleTimeOutInSeconds));
    // sets the default interrupts, in this case, things like clicks, scrolls, touches to the document
    this.idle.setInterrupts(DEFAULT_INTERRUPTSOURCES);

    this.idle.onIdleEnd.subscribe(() => {
      this.idle.stop();
      this.idle.setInterrupts(DEFAULT_INTERRUPTSOURCES);
      this.idle.watch();
    });

    this.idle.onTimeout.subscribe(() => {
      this.isIdle = false;

      this.keepalive.stop();
      this.idle.stop();
      this.logoutService.logout(true);
    });

    this.idle.onIdleStart.subscribe(() => {
      this.isIdle = true;
      this.idle.setInterrupts([]);
    });

    this.idle.onTimeoutWarning.subscribe((countdown) => {
      this.idleState =
        this.languageFileObject.default.App.Dashboard.Landing
          .CountDownTimerMessageSection1 +
        countdown +
        this.languageFileObject.default.App.Dashboard.Landing
          .CountDownTimerMessageSection2;
    });

    // sets the ping interval to 15 seconds

    this.keepalive.interval(Number(this.configs.idlePingTimeInSecons));
    this.keepalive.onPing.subscribe(() => (this.lastPing = new Date()));

    this.idle.watch();

    //Reload tabs on Company Login and Logout action
    this.broadCastChannel.onmessage = (event) => {
      if((event.data === 'companyLogin' && this.router.url.indexOf('/auth/company-login') === -1) || (event.data === 'logout' && this.router.url.indexOf('/auth/login') === -1)) {
        location.reload();
      }
    }
  }

  ngDoCheck(): void {
    this.isSubmenuOpen = this.navItems.map(_ => false);
    this.activeRoute = this.router.url.split("/dashboard");
    this.clickedPath = this.activeRoute[this.activeRoute.length - 1];
    this.clickedPath = '/dashboard' + this.clickedPath;
    this.navItems.map((elm,index) => {
      if(elm?.items){
        elm.items.map((item) => {
          if(item.path == this.clickedPath){
            this.isSubmenuOpen[index] = true;
          }
        })
      } else {
        if (elm.path == this.clickedPath) {
          this.isSubmenuOpen[index] = true;
        } else {
          this.isSubmenuOpen[index] = false;
        }
      } 
    })
  }

  toggleDrawer(drawer) {
    drawer.toggle();
  }
  onExpandedChange(expanded: boolean) {
    this.expandedMenu = expanded;
  }
  onExpanded() {
    this.expandedMenu = !this.expandedMenu;
  }
  getLoggedInName() {
    /*
        var name = this.loggedInUserDetails.getPrefferredName();
        if (name === undefined || name === null) {
          name = this.loggedInUserDetails.getLoggedInDisplayName();
        }
        */
    return this.loggedInUserDetails.getLoggedInDisplayName();
  }

  // get company configuration details
  getCompanyConfiguration() {
    const url = this.configs.companyConfigurationController;
    this._dataService.getAllByGet<any>(url).subscribe(
      (data) => {
        if (data != null) {
          if (!data.isError) {
            if (!_.isEmpty(data.returnObject)) {
              const googleAPIKey = data.returnObject.googleAPIKey;
              if (googleAPIKey) {
                this.storageService.setLocalStorage(
                  "googleAPIKey",
                  googleAPIKey
                );
              }
              this.setCompanyConfigurationStorage(data.returnObject);
            }
          }
        }
      },
      (error) => () => {
        console.log("error");
      }
    );
  }

  setCompanyConfigurationStorage(data: any) {
    let objectURL = data.logoUrl;
    this.thumbnail = this.sanitizer.bypassSecurityTrustUrl(objectURL);
    this.storageService.setLocalStorage("logoUrl", objectURL);
    this.storageService.setLocalStorage(
      "debtorInvoiceStartNumber",
      data.debtorInvoiceStartNumber
    );
    this.storageService.setLocalStorage(
      "ndisInvoicePrefix",
      data.ndisInvoicePrefix
    );
    this.storageService.setLocalStorage(
      "ageCareInvoicePrefix",
      data.ageCareInvoicePrefix
    );
    this.storageService.setLocalStorage(
      "icareInvoicePrefix",
      data.icareInvoicePrefix
    );
    this.storageService.setLocalStorage(
      "publishedShiftAheadDays",
      data.publishedShiftAheadDays
      //this.styleClass = data.mainSidePanelScss;
    );
    this.storageService.setLocalStorage(
      "creditNdisInvoicePrefix",
      data.creditNdisInvoicePrefix
    );
    this.storageService.setLocalStorage(
      "creditAgeCareInvoicePrefix",
      data.creditAgeCareInvoicePrefix
    );
    this.storageService.setLocalStorage(
      "creditIcareInvoicePrefix",
      data.creditIcareInvoicePrefix
    );
    this.storageService.setLocalStorage(
      "isKmTravelExtended",
      data.isKmTravelExtended
    );
    this.storageService.setLocalStorage(
      "clockedInBefore",
      data.clockedInBefore
    );
    this.storageService.setLocalStorage("clockedInAfter", data.clockedInAfter);
    this.storageService.setLocalStorage("kmExternalId", data.kmExternalId);
    this.storageService.setLocalStorage(
      "sleepoverWorkTypeExternalId",
      data.sleepoverWorkTypeExternalId
    );
    this.storageService.setLocalStorage("geoRadius", data.geoRadius);
    this.storageService.setLocalStorage("isAutoAcceptanceEnabled", data.isAutoAcceptanceEnabled);
    this.storageService.setLocalStorage("isShiftPeriodEnable", data.isShiftPeriodEnable);
    this.storageService.setLocalStorage("isDynamicPayrollEnable", data.isDynamicPayrollEnable);
    this.storageService.setLocalStorage("is2FaEnabled", data.is2FaEnabled);
    //Set idle timeout configuration popup
    this.setIdleConfig(data?.idleTimeSeconds, data?.idleAlertTimeOutSeconds);
  }

   public getIntegrationReferences() {

        const actionUrl = this.configs.integrationController + this.configs.getIntegrationInfo;
        const params: any = {
        };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        localStorage.setItem('integrationData', JSON.stringify(data.returnObject));
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            },
                error => {
                    this.notificationService.error(null);
                });
    }

  setActiveMenuClass(item: {
    name: string;
    submenuitems: Array<{ name: string }>;
  }) {
    if (item.submenuitems.length > 0) {
      return "submenu-open";
    } else {
      return "active-menu-item";
    }
  }

  checkForMobileView() {
    if (window.outerWidth < 2410) {
      this.sidenavMode = "over";
      this.sidenavOpened = false;
    } else {
      this.sidenavMode = "side";
      this.sidenavOpened = true;
    }
  }

  companySwitch() {
    this.router.navigate(["./auth/company-login", {}]);
  }

  signout() {
    this.logoutService.logout();
  }

  redirectToUserProfile() {
    this.hideDropdown();
    this.router.navigate(["./dashboard/user/user-profile", {}]);
  }

  hideDropdown() {
    this.showDropdown = false;
  }

  @HostListener("window:resize", ["$event"])
  onWindowResize() {
    this.checkForMobileView();
  }

  processNotification(messageCategory: Number, id: any) {
    messageCategory = Number(messageCategory);
    let downloadUrl = "";
    let successMessage;
    if (messageCategory === MessageCategory.RosterReport) {
      downloadUrl = "/dashboard/report/roster-download-history-view";
      successMessage =
        this.languageFileObject.default.App.Dashboard.Roster
          .RosterDownloadHistory.ReportGenerationSuccess;
    } else if (messageCategory === MessageCategory.DebtorBillingDownload) {
      downloadUrl = "/dashboard/report/debtor-agency/debtor-billing-history";
      successMessage =
        this.languageFileObject.default.App.Dashboard.Roster.DebtorBillingExport
          .ReportGenerationSuccess;
    } else if (messageCategory === MessageCategory.BillingTotalHours) {
      downloadUrl = "/dashboard/report/billing/billing-total-hours-history";
      successMessage =
        this.languageFileObject.default.App.Dashboard.Roster
          .BillingTotalHoursExport.ReportGenerationSuccess;
    } else if (messageCategory === MessageCategory.PayrollTimeSheet) {
      downloadUrl =
        "/dashboard/report/payroll-export/payroll-timesheet-history-view";
      successMessage =
        this.languageFileObject.default.App.Dashboard.PayRoll.TimeSheetHistory
          .ReportGenerationSuccess;
    } else if (messageCategory === MessageCategory.ShiftScheduledReport) {
      downloadUrl = "/dashboard/report/shift-scheduled-report-history";
      successMessage =
        this.languageFileObject.default.App.Dashboard.Roster
          .ShiftScheduledReport.ReportGenerationSuccess;
    } else if (messageCategory === MessageCategory.ShiftReport) {
      downloadUrl = "/dashboard/report/shifts/shift-details-history";
      successMessage =
        this.languageFileObject.default.App.Dashboard.Roster.ShiftDetailsHistory
          .ReportGenerationSuccess;
    } else if (messageCategory === MessageCategory.ClientExpenseExport) {
      downloadUrl = "/dashboard/report/client-expense-export";
      successMessage =
        this.languageFileObject.default.App.Dashboard.Report.ClientExpenseExport
          .ReportGenerationSuccess;
    } else if (messageCategory === MessageCategory.AgeCareFinanceUpload) {
      downloadUrl = "/dashboard/agecarefinance";
      successMessage =
        this.languageFileObject.default.App.Dashboard.AgeCareFinance.AgeCareFinanceUploadSuccess;
    } else if (messageCategory === MessageCategory.DeletedShiftsReport) {
      downloadUrl = "/dashboard/report/deleted-shifts";
      successMessage =
        this.languageFileObject.default.App.Dashboard.Roster
          .RosterDownloadHistory.DeleteReportGenerationSuccess;
    }

    if (!_.isEmpty(downloadUrl)) {
      if (this.router.url === downloadUrl) {
        window.location.reload();
      } else {
        const param = { downloadId: id };
        this.notificationService.sucess({
          customDisplayMsg: successMessage,
          title: "",
          url: downloadUrl,
          urlParam: param,
        });
      }
    }
    this.router.url;
  }

  redirectToNotificationPage(id: number, messageCategory: number) {
    messageCategory = Number(messageCategory);
    if (messageCategory === MessageCategory.EmployeeDownload)
      this.router.navigate([
        "./dashboard/employee/employee-download-history",
        { downloadId: id },
      ]);
    else if (messageCategory === MessageCategory.EmployeeUpload)
      this.router.navigate([
        "./dashboard/employee/employee-upload-history",
        { uploadId: id },
      ]);
    else if (messageCategory === MessageCategory.DebtorBillingDownload)
      this.router.navigate([
        "./dashboard/report/debtor-agency/debtor-billing-history",
        { downloadId: id },
      ]);
    else if (messageCategory === MessageCategory.PayrollTimeSheet)
      this.router.navigate([
        "./dashboard/report/payroll-export/payroll-timesheet-history-view",
        { downloadId: id },
      ]);
    else if (messageCategory === MessageCategory.BillingTotalHours)
      this.router.navigate([
        "./dashboard/report/billing/billing-total-hours-history",
        { downloadId: id },
      ]);
    else if (messageCategory === MessageCategory.ShiftScheduledReport)
      this.router.navigate([
        "./dashboard/report/shift-scheduled-report-history",
        { downloadId: id },
      ]);
    else if (messageCategory === MessageCategory.RosterReport)
      this.router.navigate([
        "./dashboard/report/roster-download-history-view",
        { downloadId: id },
      ]);
    else if (messageCategory === MessageCategory.ClientExpenseExport)
      this.router.navigate([
        "./dashboard/report/client-expense-export",
        { downloadId: id },
      ]);
    else if (messageCategory === MessageCategory.DeletedShiftsReport)
      this.router.navigate([
        "./dashboard/report/deleted-shifts",
        { downloadId: id },
      ]);
    this.notificationList = _.without(
      this.notificationList,
      _.findWhere(this.notificationList, {
        id: id.toString(),
      })
    );
  }
  public expanded = false;
  public activeItemsCount = 0;
  public isAdministratorAvailable: boolean = false;
  public navItems: any[] = [
    {
      id: 0,
      text: "Dashboard",
      icon: "dashboard-icon",
      path: "/dashboard/landing",
      permissionList: ["DashboardView"],
      isParent: true,
    },
    {
      id: 1,
      text: "Clients",
      icon: "client-icon",
      path: "/dashboard/client",
      permissionList: ["ClientView"],
      isParent: true,
    },
    {
      id: 2,
      text: "Pricelist",
      icon: "pricelist-icon",
      permissionList: [
        "LineItemView",
        "LineItemCreate",
        "ManageAgedCarePriceList",
        "ViewAgedCarePriceList",
        "ManageIcarePriceList",
        "ViewIcarePriceList",
      ],
      isParent: true,
      items: [
        {
          id: 0,
          text: "Subsidy Management",
          path: "/dashboard/priceList/subsidy-management",
          permissionList: ["ViewSubsidyManagement"],
        },
        {
          id: 6,
          text: "NDIS Upload History",
          path: "/dashboard/priceList/ndis-price-list-upload-history",
          permissionList: ["UploadNDISPriceList"],
        },
      ],
    },
    {
      id: 3,
      text: "Approvals",
      icon: "expense-icon",
      permissionList: ["ViewExpensesApprovals"],
      isParent: true,
      items: [
        {
          id: 1,
          text: "Expense Approval",
          path: "/dashboard/approvals/expenses-approval-landing",
          permissionList: ["ViewExpensesApprovals"],
        },
      ],
    },
    {
      id: 4,
      text: "Team Members",
      icon: "teammembers-icon",
      permissionList: [
        "EmployeeList",
        "EmployeeDownload",
        "EmployeeUpload",
        "ViewEmployeeAllRecords",
      ],
      isParent: true,
      items: [
        {
          id: 1,
          text: "Team Member List",
          path: "/dashboard/employee/employee-list",
          permissionList: ["EmployeeList", "ViewEmployeeAllRecords"],
        },
        {
          id: 2,
          text: "Upload History",
          path: "/dashboard/employee/employee-upload-history",
          permissionList: ["EmployeeUpload"],
        },
        {
          id: 3,
          text: "Download History",
          path: "/dashboard/employee/employee-download-history",
          permissionList: ["EmployeeDownload"],
        },
      ],
    },
    {
      id: 5,
      text: "Roster",
      icon: "roster-icon",
      permissionList: [
        "RosterViewByResourceView",
        "RosterViewByClientView",
        "RosterViewByBusinessPartnerView",
      ],
      isParent: true,
      items: [
        {
          id: 1,
          text: "Roster View",
          path: "/dashboard/roster/roster-view-by-resource",
        },
        {
          id: 2,
          text: "Roster Review Approval",
          path: "/dashboard/roster/roster-review-approval",
        },
      ],
    },
    {
      id: 6,
      text: "Incidents",
      icon: "incidents-icon",
      path: "/dashboard/incidents",
      permissionList: ["IncidentList", "ViewAllIncidents"],
      isParent: true,
    },
    {
      id: 7,
      text: "Forms",
      icon: "forms-icon",
      path: "/dashboard/form-builder/form-builder-landing",
      permissionList: ["FormListView"],
      isParent: true,
    },
    {
      id: 8,
      text: "Reports",
      icon: "reports-icon",
      permissionList: [
        "Roster",
        "ViewRoster",
        "DebtorAgency",
        "Billing",
        "Payroll",
        "ShiftScheduled",
        "Shift",
        "ClientExpenses",
        "ViewDebtorAgency",
        "ViewBilling",
        "ViewPayroll",
        "ViewShiftScheduled",
        "ViewShift",
        "ViewAllClientExpenseReportExports",
        "ViewAllUserExport"],
        isParent: true,
        items: [
        {
          id: 1,
          text: "Roster",
          path: "/dashboard/report/roster-download-history-view",
          permissionList: ["Roster", "ViewRoster"]
        },
        {
          id: 2,
          text: "Debtor/Agency",
          path: "/dashboard/report/debtor-agency/debtor-billing-history",
          permissionList: ["DebtorAgency", "ViewDebtorAgency"]
        },
        {
          id: 3,
          text: "Billing",
          path: "/dashboard/report/billing/billing-total-hours-history",
          permissionList: ["Billing", "ViewBilling"]
        },
        {
          id: 4,
          text: "Payroll",
          path: "/dashboard/report/payroll-export/payroll-timesheet-history-view",
          permissionList: ["Payroll", "ViewPayroll"]
        },
        {
          id: 5,
          text: "Shift Schedules",
          path: "/dashboard/report/shift-scheduled-report-history",
          permissionList: ["ShiftScheduled", "ViewShiftScheduled"]
        },
        {
          id: 6,
          text: "Shift",
          path: "/dashboard/report/shifts/shift-details-history",
          permissionList: ["Shift", "ViewShift"]
        },
        {
          id: 7,
          text: "Client Expenses",
          path: "/dashboard/report/client-expense-export",
          permissionList: ["ClientExpenses", "ViewAllClientExpenseReportExports"]
        },
        {
          id: 8,
          text: "Audit",
          path: "/dashboard/report/audit",
          permissionList: ["AuditLog"]
        },
        {
          id: 9,
          text: "Aged Care Claim",
          path: "/dashboard/report/aged-care-claim/aged-care-claim-history",
          permissionList: ["ViewAgedCareClaim", "ManageAgedCareClaim"]
        },
        {
          id: 10,
          text: "Client Notes",
          path: "/dashboard/report/client-shift-notes"
        },
        {
          id: 11,
          text: "Deleted Shifts",
          path: "/dashboard/report/deleted-shifts",
          permissionList: ["ViewDeletedShiftsReport"]
        },
      ],
    },
    {
      id: 9,
      text: "Users",
      icon: "user-icon",
      path: "/dashboard/user/user-landing",
      permissionList: ["UserView", "UserEdit", "UserCreate"],
      isParent: true,
    },
    {
      id: 10,
      text: "Roles",
      icon: "roles-icon",
      path: "/dashboard/role",
      permissionList: ["RlView", "RLAdd", "RlEdit"],
      isParent: true,
    },
    {
      id: 11,
      text: "Age Care Finance",
      icon: "finance-icon",
      path: "/dashboard/agecarefinance",
      permissionList: ["ViewAgeCareFinance"],
      isParent: true,
    },
    {
      id: 12,
      text: "Administrator",
      icon: "administrator-icon",
      permissionList: ["ItemView", "ItemCreate"],
      isParent: true,
      items: [
        {
          id: 1,
          text: "Subsidiary",
          path: "/dashboard/administrator/subsidiary",
          permissionList: [
            "SubsidiaryView",
            "SubsidiaryEdit",
            "SubsidiaryCreate",
          ],
        },
        {
          id: 2,
          text: "Holiday",
          path: "/dashboard/administrator/calendar-events",
          permissionList: ["CalendarEventManage", "CalendarEventView"],
        },
        {
          id: 3,
          text: "Debtors",
          path: "/dashboard/administrator/debtor",
          permissionList: ["DebtorView", "DebtorList", "ManageDebtor"],
        },
        {
          id: 4,
          text: "Profile Image Approvals",
          path: "/dashboard/administrator/profile-image-approvals",
          permissionList: ["ManageProfileImageApproval"],
        },
        {
          id: 5,
          text: "Suppliers",
          path: "/dashboard/administrator/supplier",
          permissionList: ["ViewSupplier", "ManageSupplier"],
        },
        {
          id: 6,
          text: "Vendors",
          path: "/dashboard/administrator/vendor",
          permissionList: ["BusinessPartnerView", "BusinessPartnerManage"],
        },
        {
          id: 7,
          text: "Registration Groups",
          path: "/dashboard/settings/registration-group",
          permissionList: ["RegistrationGroupView"],
        },
        {
          id: 8,
          text: "Items",
          path: "/dashboard/settings/item-builder",
          permissionList: ["ItemView", "ItemCreate"],
        },
        {
          id: 9,
          text: "Item Types",
          path: "/dashboard/settings/item-type",
          permissionList: ["ItemTypeView", "ItemTypeCreate"],
        },
        {
          id: 10,
          text: "Client Types",
          path: "/dashboard/settings/client-type",
          permissionList: ["ClientTypeView", "ClientTypeCreate"],
        },
        {
          id: 11,
          text: "Status Types",
          path: "/dashboard/settings/dynamic-status",
          permissionList: [
            "DynamicStatusView",
            "DynamicStatusCreate",
            "DynamicStatusEdit",
            "DynamicStatusDelete",
          ],
        },
        {
          id: 12,
          text: "Company Configuration",
          path: "/dashboard/settings/company-configuration",
          permissionList: ["CompanyConfiguration"],
        },
        {
          id: 13,
          text: "Custom Levels",
          path: "/dashboard/settings/custom-levels",
          permissionList: ["ViewCustomLevels"],
        },
        {
          id: 14,
          text: "Custom Flags",
          path: "/dashboard/settings/custom-flags",
          permissionList: ["ViewCustomFlags"],
        },
      ],
    },
  ];

  //   onSelect(ev: DrawerSelectEvent) {
  //     this.router.navigate([ev.item.path]);
  //   }

  checkActiveItemsCount() {
    this.navItems.forEach((val) => {
      let isAllTrue = false;
      let allPermissions = this.permissionsService.getPermissions();
      if (val?.permissionList && val?.permissionList?.length > 0) {
        val.permissionList.forEach((val, i) => {
          if (allPermissions.hasOwnProperty(val)) {
            isAllTrue = true;
          }
        });
      } else {
        isAllTrue = true;
      }
      if (isAllTrue && val.id === 10) {
        this.isAdministratorAvailable = true;
      }
      if (isAllTrue) {
        this.activeItemsCount++;
      }
    });
  }

  getClassForSideMenu(id) {
    let className = "";
    if (id === 12) {
      if (this.activeItemsCount <= 2 && this.isAdministratorAvailable) {
        className = "xs-menu-items";
      } else if (
        this.activeItemsCount > 2 &&
        this.activeItemsCount <= 4 &&
        this.isAdministratorAvailable
      ) {
        className = "s-menu-items";
      } else if (
        this.activeItemsCount > 4 &&
        this.activeItemsCount <= 6 &&
        this.isAdministratorAvailable
      ) {
        className = "m-menu-items";
      } else if (
        this.activeItemsCount > 6 &&
        this.activeItemsCount <= 8 &&
        this.isAdministratorAvailable
      ) {
        className = "l-menu-items";
      } else if (
        this.activeItemsCount > 8 &&
        this.activeItemsCount <= 10 &&
        this.isAdministratorAvailable
      ) {
        className = "xl-menu-items";
      } else if (this.activeItemsCount > 10 && this.isAdministratorAvailable) {
        className = "custom-mat-menu";
      }
    } else if(id === 8) {
      className = 'report-menu-panel'
    }
    return className;
  }

  toggleSuboptions(option: string) {
    if (this.suboption === option) {
      this.suboption = null;
    } else {
      this.suboption = option;
    }
  }

  public expandedIndices = [2];

  public isItemExpanded: DrawerItemExpandedFn = (item): boolean => {
    return this.expandedIndices.indexOf(item.id) >= 0;
  };

  public onSelect(ev: DrawerSelectEvent): void {
    this.selected = ev.item.text;
    const current = ev.item.id;

    if (this.expandedIndices.indexOf(current) >= 0) {
      this.expandedIndices = this.expandedIndices.filter(
        (id) => id !== current
      );
    } else {
      this.expandedIndices.push(current);
    }
  }
  @ViewChild(MatMenuTrigger) trigger: MatMenuTrigger;

  someMethod() {
    this.trigger.openMenu();
  }

  public disableSubMenuColor() {
    this.clickedPath = ``;
  }

  redirectToRoute(url) {
    this.router.navigate([url]);
    this.expandedMenu = false;
  }

  @HostListener('document:click', ['$event'])
  onClick(event: MouseEvent) {
    if(this.expandedMenu) {
      const target = event.target as HTMLElement;
      const outsideElement = document.querySelector('.dash') as HTMLElement;
      const topbarElement = document.querySelector('.top-toolbar') as HTMLElement;
      const toggleElement = document.querySelector('.icon-menu') as HTMLElement;
      if(outsideElement.contains(target) || (topbarElement.contains(target) && !toggleElement.contains(target))){
        this.expandedMenu = false;
      }
    }
  }
  
  @HostListener('window:popstate', ['$event'])
  onPopState(event) {
    if(this.expandedMenu) {
      this.expandedMenu = false;
    }
  }

  open(event) {
    this.isSubMenuOpened = true;
  }

  close(event) {
    this.isSubMenuOpened = false;
  }

  loadClientTypeDetails() {
    const url = this.configs.clientTypeController + 'GetClientTypes';

    var params: any = { ...this.state };
    this._dataService.getAllByPost<any>(url, params)
        .subscribe(data => {
            if (data != null) {
                if (!data.isError) {
                    if (!_.isEmpty(data.returnObject)) {
                        this.clientTypeList = data.returnObject.data;
                        this.addActivePriceListItemsToNav();
                    }
                }
                else {
                    this.notificationService.error(data.messages[0].description);
                }
            }
        },
        error => () => {
            console.log('error');
            this.notificationService.error(null);
        });
  }

  addActivePriceListItemsToNav(): void {
    const priceListItems: any[] = [];
    priceListItems.push({
      id: 0,
      text: "Subsidy Management",
      path: "/dashboard/priceList/subsidy-management",
      permissionList: ["ViewSubsidyManagement"],
    });
    const addClientTypeItem = (clientTypeId: number, pathPrefix: string, permission: string) => {
      const item = this.clientTypeList?.find(ct => ct.id === clientTypeId && ct.isActive);
      if (item) {
        priceListItems.push({
          id: item.id,
          text: `${item.name} Price List`,
          path: `/dashboard/priceList/${pathPrefix}/${item.name}`,
          permissionList: [permission],
        });
      }
    };
    addClientTypeItem(this.clientTypes.ndis, 'line-items', 'LineItemView');
    addClientTypeItem(this.clientTypes.cdc, 'aged-care', 'ViewAgedCarePriceList');
    addClientTypeItem(this.clientTypes.icare, 'icare', 'ViewIcarePriceList');
    addClientTypeItem(this.clientTypes.private, 'private', 'ViewPrivatePriceList');
    priceListItems.push({
      id: 6,
      text: "NDIS Upload History",
      path: "/dashboard/priceList/ndis-price-list-upload-history",
      permissionList: ["UploadNDISPriceList"],
    });
    this.navItems[2].items = priceListItems;
  }
}