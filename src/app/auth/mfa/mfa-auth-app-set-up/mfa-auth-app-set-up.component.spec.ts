import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MfaAuthAppSetUpComponent } from './mfa-auth-app-set-up.component';

describe('MfaAuthAppSetUpComponent', () => {
  let component: MfaAuthAppSetUpComponent;
  let fixture: ComponentFixture<MfaAuthAppSetUpComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [MfaAuthAppSetUpComponent]
    });
    fixture = TestBed.createComponent(MfaAuthAppSetUpComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
