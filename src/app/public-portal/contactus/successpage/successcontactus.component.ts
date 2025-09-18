import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';

@Component({
    selector: 'successcontactus',
    templateUrl: './successcontactus.component.html',
    styleUrls: ['./successcontactus.component.scss']
})
export class SuccessContactUsComponent implements OnInit {

    public sidenavMode: string = 'side';
    public sidenavOpened: boolean = true;
    public hamburgerMenuOpened: boolean = false;

    constructor(private router: Router) { }

    ngOnInit(): void {
       
    }

    intializeComponents() {

    
    }

    redirectToContactUs() {
        this.router.navigate(['../public/contactus']);
    }

}