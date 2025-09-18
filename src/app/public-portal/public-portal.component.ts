import { Component, OnInit } from '@angular/core';

@Component({
    selector: 'public-portal',
    templateUrl: './public-portal.component.html'
})
export class PublicPortalComponent implements OnInit {

    public sidenavMode: string = 'side';
    public sidenavOpened: boolean = true;

    constructor() { }

    ngOnInit(): void {
    }

}