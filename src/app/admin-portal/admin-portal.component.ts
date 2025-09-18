import { Component, HostListener, OnInit, ViewChild } from '@angular/core';
import { MatSidenav } from '@angular/material/sidenav';
import { Router } from '@angular/router';
import { Idle, DEFAULT_INTERRUPTSOURCES } from '@ng-idle/core';
import { Keepalive } from '@ng-idle/keepalive';
import { DataService } from "../../shared/services/global/data.service";
import { AuthTokenHandlerService } from 'src/shared/services/global/authenciation-token-handler';
import { LogoutHandlerService } from 'src/shared/services/global/logout-handler.service';
import { StorageUserDetailsHandlerService } from 'src/shared/services/global/storageuserdetailshandler';
import { Configuration } from 'src/shared/utilities/configuration';
import { DrawerItemExpandedFn, DrawerItem, DrawerSelectEvent } from "@progress/kendo-angular-layout";

@Component({
    selector: 'app-admin-portal',
    templateUrl: './admin-portal.component.html',
    styleUrls: ['./admin-portal.component.scss']
})
export class AdminPortalComponent implements OnInit {

    public sidenavMode: string = "side";
    public sidenavOpened: boolean = true;
    thumbnail: any;
    selected: any;
    public activeRoute: any;
    public clickedPath: any;
    public expandedMenu: boolean = false;
    public menuItems: Array<{
        permissionList: Array<string>;
        name: string;
        icon: string;
        routerLink: string;
        queryParams: any;
        submenuitems: Array<{
            permissionList: Array<string>;
            name: string;
            icon: string;
            routerLink: string;
        }>;
        submenuOpen: boolean;
    }> = [
            {
                permissionList: null,
                name: "Dashboard",
                icon: "fa fa-tachometer",
                routerLink: ".",
                queryParams: {},
                submenuitems: [],
                submenuOpen: false,
            }
        ];
    public selectedItem: { name: string; submenuitems: Array<{ name: string }> } =
        this.menuItems[0];
    public userName: string;
    companyName: string;
    public showDropdown: boolean = false;
    profilePicUrl: string;

    public styleClass: string;

    idleState = "Not started.";
    public isIdle = false;
    lastPing?: Date = null;
    idleTime: any = 5;
    languageFileObject: any;

    @ViewChild('sidenav', { static: true }) public sidenav: MatSidenav;

    constructor(
        private loggedInUserDetails: StorageUserDetailsHandlerService,
        private authTokenService: AuthTokenHandlerService,
        private router: Router,
        private configs: Configuration,
        private _dataService: DataService,
        private idle: Idle,
        private keepalive: Keepalive,
        private logoutService: LogoutHandlerService
    ) {
        this.languageFileObject = this.configs.languageFileObject;
        this.activeRoute = this.router.url.split('/dashboard')
        this.clickedPath = this.activeRoute[this.activeRoute.length - 1];
        this.clickedPath = '.'+ this.clickedPath;
        this.idleTime = Number(this.configs.idleTimeInSeconds);

        // sets an idle timeout of 5 seconds, for testing purposes.
        idle.setIdle(this.idleTime);
        // sets a timeout period of 5 seconds. after 10 seconds of inactivity, the user will be considered timed out.
        idle.setTimeout(Number(this.configs.idleTimeOutInSeconds));
        // sets the default interrupts, in this case, things like clicks, scrolls, touches to the document
        idle.setInterrupts(DEFAULT_INTERRUPTSOURCES);

        idle.onIdleEnd.subscribe(() => {
            this.reset();
        });

        idle.onTimeout.subscribe(() => {
            this.isIdle = false;

            this.keepalive.stop();
            this.idle.stop();
            this.logoutService.logout(true);
        });

        idle.onIdleStart.subscribe(() => {
            this.isIdle = true;
        });

        idle.onTimeoutWarning.subscribe((countdown) => {
            this.idleState =
                this.languageFileObject.default.App.Dashboard.Landing
                    .CountDownTimerMessageSection1 +
                countdown +
                this.languageFileObject.default.App.Dashboard.Landing
                    .CountDownTimerMessageSection2;
        });

        // sets the ping interval to 15 seconds

        keepalive.interval(Number(this.configs.idlePingTimeInSecons));

        keepalive.onPing.subscribe(() => (this.lastPing = new Date()));

        idle.watch();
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

        this.profilePicUrl = this.loggedInUserDetails.getProfilePic();
    }

    getLoggedInName() {
        /*
        var name = this.loggedInUserDetails.getPrefferredName();
        if (name === undefined || name === null) {
          name = this.loggedInUserDetails.getLoggedInDisplayName();
        }
        */
        return this.loggedInUserDetails.getLoggedInUserName();
    }

    toggleMenuItem(
        event: any,
        item: {
            name: string;
            submenuitems: Array<{ name: string }>;
            submenuOpen: boolean;
            routerLink: string;
        }
    ) {
        this.selectedItem = item;

        if (item.submenuitems.length > 0) {
            item.submenuOpen = !item.submenuOpen;
        } else {
            this.menuItems.forEach((element) => {
                if (element.submenuitems.length > 0) {
                    element.submenuOpen = false;
                }
            });
            this.sidenav.close();
            let splitString = item.routerLink.split(".", 2);
            if (splitString.length == 2) {
                this.router.navigate(["./dashboard" + splitString[1], {}]);
            }
        }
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

    ngDoCheck(): void {
        this.activeRoute = this.router.url.split('/dashboard')
        this.clickedPath = this.activeRoute[this.activeRoute.length - 1];
        this.clickedPath = '.'+ this.clickedPath;
      }

      public disableSubMenuColor(){
        this.clickedPath = ``;
    }

    toggleDrawer(drawer) {
        drawer.toggle();
        this.expandedMenu = !this.expandedMenu;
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

  public expanded = false;
  public navItems = [
    { id: 0, text: 'Dashboard', icon: 'dashboard-icon', path: "/dashboard/landing"}

  ];
    
}
