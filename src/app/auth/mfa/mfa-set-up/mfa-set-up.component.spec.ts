import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MfaSetUpComponent } from './mfa-set-up.component';

describe('MfaSetUpComponent', () => {
  let component: MfaSetUpComponent;
  let fixture: ComponentFixture<MfaSetUpComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [MfaSetUpComponent]
    });
    fixture = TestBed.createComponent(MfaSetUpComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
