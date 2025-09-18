import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';

@Component({
    selector: 'landing',
    templateUrl: './landing.component.html',
    styleUrls: ['./landing.component.scss']
})
export class LandingComponent implements OnInit {

    public sidenavMode: string = 'side';
    public sidenavOpened: boolean = true;
    public hamburgerMenuOpened: boolean = false;
    //links = [{ name: "Sign In", routerLink:"../auth/login"},{name:"I'm Seeking Support",routerLink:"./seeking-support"}];
    //activeLink = this.links[0];

    constructor(private router: Router) { }

    ngOnInit(): void {
    }

    redirectToContactUs() {
        this.router.navigate(['../public/contactus']);
    }

}